import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface DbEvent {
  id: string;
  slug: string;
  title: string;
  city: string;
  date_label: string;
  venue: string;
  category: string;
  price_fcfa: number;
  image_url: string;
  total_seats: number;
  ticket_types?: DbTypeTicket[]
}

export interface DbTicket {
  id: string;
  event_id: string;
  dossier_ref: string;
  scan_token: string;
  holder_name: string;
  holder_phone: string;
  operator: "mixx";
  amount_fcfa: number;
  payment_reference: string | null;
  status: "pending" | "active" | "used";
  created_at: string;
  ticket_types_id: DbTypeTicket | null;
  events?: DbEvent;
}

export interface DbTypeTicket {
  id: string;
  event_id: string;
  name: string;
  persons_count: number;
  price_fcfa: number;
}

export interface CreateTicketInput {
  event_id: string;
  ticket_type_id: string | null;
  holder_name: string;
  holder_phone: string;
  operator: "mixx";
  amount_fcfa: number;
}

export interface TicketWithDetails extends DbTicket {
  ticket_types?: DbTypeTicket | null;
  events?: DbEvent;
}

export async function fetchTicketByDossier(
  dossierRef: string
): Promise<TicketWithDetails | null> {
  const cleanedDossier = dossierRef.trim().toUpperCase();
  if (!cleanedDossier) return null;

  const { data, error } = await supabase
    .from("tickets")
    .select(`
      *,
      ticket_types (
        id,
        event_id,
        name,
        persons_count,
        price_fcfa
      ),
      events (
        id,
        slug,
        title,
        city,
        date_label,
        venue,
        category,
        price_fcfa,
        image_url,
        total_seats
      )
    `)
    .eq("dossier_ref", cleanedDossier)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("Erreur lors du chargement du billet :", error.message);
    return null;
  }

  return data;
}

export async function createTicketOrder(input: CreateTicketInput) {
  const randomSuffix = Math.random().toString(36).substring(2, 7).toUpperCase();
  const dossierRef = `YOLO-${randomSuffix}`;
  const scanToken = `SCAN-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

  const { data, error } = await supabase
    .from("tickets")
    .insert({
      event_id: input.event_id,
      ticket_type_id: input.ticket_type_id,
      dossier_ref: dossierRef,
      scan_token: scanToken,
      holder_name: input.holder_name.trim(),
      holder_phone: input.holder_phone.trim(),
      operator: input.operator,
      amount_fcfa: input.amount_fcfa,
      status: "pending",
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function updateTicketPaymentReference(
  dossierRef: string,
  paymentReference: string
): Promise<boolean> {
  const cleanedDossier = dossierRef.trim().toUpperCase();
  const cleanedRef = paymentReference.trim();

  if (!cleanedDossier || !cleanedRef) {
    return false;
  }

  try {
    const response = await fetch("/api/tickets/payment-reference", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        dossier_ref: cleanedDossier,
        payment_reference: cleanedRef,
      }),
    });

    if (!response.ok) {
      const payload = await response.json().catch(() => null);
      console.error(
        "Erreur mise à jour référence paiement :",
        payload?.error ?? response.statusText
      );
      return false;
    }

    return true;
  } catch (err) {
    console.error("Erreur réseau mise à jour référence paiement :", err);
    return false;
  }
}

export async function createOrReusePendingTicket(input: CreateTicketInput) {
  const cleanedPhone = input.holder_phone.replace(/\s+/g, "").trim();

  // 1. Vérifier s'il existe déjà une réservation en attente pour ce numéro et cette formule
  let existingQuery = supabase
    .from("tickets")
    .select("*")
    .eq("event_id", input.event_id)
    .eq("holder_phone", cleanedPhone)
    .eq("status", "pending");

  if (input.ticket_type_id) {
    existingQuery = existingQuery.eq("ticket_type_id", input.ticket_type_id);
  } else {
    existingQuery = existingQuery.is("ticket_type_id", null);
  }

  const { data: existingTicket } = await existingQuery.maybeSingle();

  if (existingTicket) {
    return existingTicket;
  }

  // 2. Sinon, créer un nouveau ticket unique
  const randomSuffix = Math.random().toString(36).substring(2, 7).toUpperCase();
  const dossierRef = `YOLO-${randomSuffix}`;
  const scanToken = `SCAN-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

  const { data, error } = await supabase
    .from("tickets")
    .insert({
      event_id: input.event_id,
      ticket_type_id: input.ticket_type_id,
      dossier_ref: dossierRef,
      scan_token: scanToken,
      holder_name: input.holder_name.trim(),
      holder_phone: cleanedPhone,
      operator: "mixx",
      amount_fcfa: input.amount_fcfa,
      status: "pending",
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export function formatFcfa(amount: number): string {
  return `${amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} FCFA`;
}

export async function fetchEventsWithTicketTypes(): Promise<DbEvent[]> {
  const { data, error } = await supabase
    .from("events")
    .select(`
      *,
      ticket_types (
        id,
        event_id,
        name,
        persons_count,
        price_fcfa
      )
    `)
    .order("created_at", { ascending: true })
    .order("price_fcfa", { referencedTable: "ticket_types", ascending: true });

  if (error) {
    console.error("Erreur lors du chargement du catalogue :", error.message);
    return [];
  }

  return data ?? [];
}

export async function fetchEventBySlug(slug: string): Promise<DbEvent | null> {
  const { data, error } = await supabase
    .from("events")
    .select(`
      *,
      ticket_types (
        id,
        event_id,
        name,
        persons_count,
        price_fcfa
      )
    `)
    .eq("slug", slug)
    .order("price_fcfa", { referencedTable: "ticket_types", ascending: true })
    .single();

  if (error) {
    console.error("Erreur lors du chargement événement :", error.message);
    return null;
  }
  return data;
}