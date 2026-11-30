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

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const dossierRef = String(body?.dossier_ref ?? "")
      .trim()
      .toUpperCase();
    const paymentReference = String(body?.payment_reference ?? "").trim();

    if (!dossierRef || !paymentReference) {
      return NextResponse.json(
        { error: "Référence de dossier ou référence de paiement manquante." },
        { status: 400 }
      );
    }

    const supabaseAdmin = getSupabaseAdmin();

    const { data: ticket, error: fetchError } = await supabaseAdmin
      .from("tickets")
      .select("dossier_ref, status")
      .eq("dossier_ref", dossierRef)
      .maybeSingle();

    if (fetchError) {
      return NextResponse.json({ error: fetchError.message }, { status: 500 });
    }

    if (!ticket) {
      return NextResponse.json(
        { error: "Billet introuvable." },
        { status: 404 }
      );
    }

    if (ticket.status === "used") {
      return NextResponse.json(
        { error: "Ce billet a déjà été utilisé." },
        { status: 409 }
      );
    }

    const { error: updateError } = await supabaseAdmin
      .from("tickets")
      .update({ payment_reference: paymentReference })
      .eq("dossier_ref", dossierRef);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erreur serveur." },
      { status: 500 }
    );
  }
}