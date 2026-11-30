import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function getSupabaseAdmin() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Variables NEXT_PUBLIC_SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY manquantes."
    );
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });
}

function isAdminAuthorized(req: NextRequest): boolean {
  const expectedPin = process.env.ADMIN_TICKET_PIN;
  const providedPin = req.headers.get("x-admin-pin");
  return Boolean(expectedPin && providedPin && providedPin === expectedPin);
}

export async function GET(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: "Accès non autorisé." }, { status: 401 });
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();
    const { data, error } = await supabaseAdmin
      .from("tickets")
      .select(`
        *,
        ticket_types (
          id,
          name,
          persons_count,
          price_fcfa
        ),
        events (
          id,
          title,
          date_label,
          venue
        )
      `)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ tickets: data ?? [] });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erreur serveur." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: "Accès non autorisé." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const dossierRef = String(body?.dossier_ref ?? "")
      .trim()
      .toUpperCase();
    const targetStatus = body?.status as "active" | "used" | undefined;
    const paymentReference =
      typeof body?.payment_reference === "string"
        ? body.payment_reference.trim()
        : undefined;

    if (!dossierRef || (targetStatus !== "active" && targetStatus !== "used")) {
      return NextResponse.json(
        { error: "Paramètres de mise à jour invalides." },
        { status: 400 }
      );
    }

    const supabaseAdmin = getSupabaseAdmin();

    const { data: currentTicket, error: fetchError } = await supabaseAdmin
      .from("tickets")
      .select("*")
      .eq("dossier_ref", dossierRef)
      .maybeSingle();

    if (fetchError) {
      return NextResponse.json({ error: fetchError.message }, { status: 500 });
    }

    if (!currentTicket) {
      return NextResponse.json(
        { error: "Billet introuvable." },
        { status: 404 }
      );
    }

    if (targetStatus === "active" && currentTicket.status === "used") {
      return NextResponse.json(
        { error: "Impossible de réactiver un billet déjà utilisé." },
        { status: 409 }
      );
    }

    if (targetStatus === "used" && currentTicket.status !== "active") {
      return NextResponse.json(
        {
          error:
            currentTicket.status === "used"
              ? "Ce billet a déjà été scanné et utilisé."
              : "Ce billet n'est pas encore payé / actif.",
        },
        { status: 409 }
      );
    }

    const updatePayload: {
      status: "active" | "used";
      payment_reference?: string | null;
      scanned_at?: string;
    } = {
      status: targetStatus,
    };

    if (paymentReference !== undefined) {
      updatePayload.payment_reference = paymentReference || null;
    }

    if (targetStatus === "used") {
      updatePayload.scanned_at = new Date().toISOString();
    }

    const { data: updatedTicket, error: updateError } = await supabaseAdmin
      .from("tickets")
      .update(updatePayload)
      .eq("dossier_ref", dossierRef)
      .select(`
        *,
        ticket_types (
          id,
          name,
          persons_count,
          price_fcfa
        ),
        events (
          id,
          title,
          date_label,
          venue
        )
      `)
      .single();

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({ ticket: updatedTicket });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erreur serveur." },
      { status: 500 }
    );
  }
}