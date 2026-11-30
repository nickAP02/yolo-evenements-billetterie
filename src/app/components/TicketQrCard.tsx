"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  updateTicketPaymentReference,
  type TicketWithDetails,
} from "@/lib/supabase";

interface TicketQrCardProps {
  ticket: TicketWithDetails;
}

function buildTicketQrUrl(dossierRef: string, origin: string): string {
  const cleanRef = dossierRef.trim().toUpperCase();
  if (!cleanRef) return "";

  const envSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  const baseUrl = envSiteUrl || origin.trim().replace(/\/+$/, "");

  if (!baseUrl) {
    return `/billet/${encodeURIComponent(cleanRef)}`;
  }

  return `${baseUrl}/billet/${encodeURIComponent(cleanRef)}`;
}

export function TicketQrCard({ ticket }: TicketQrCardProps) {
  const ticketTypeName = ticket.ticket_types?.name ?? "Ticket standard";
  const personsCount = ticket.ticket_types?.persons_count ?? 1;
  const eventTitle = ticket.events?.title ?? "Événement YOLO";
  const eventCategory = ticket.events?.category ?? "Événement";
  const eventDate = ticket.events?.date_label ?? "";
  const eventVenue = ticket.events?.venue ?? "";
  const eventCity = ticket.events?.city ?? "Lomé, Togo";

  const [origin, setOrigin] = useState("");
  const [paymentRefInput, setPaymentRefInput] = useState(
    ticket.payment_reference ?? ""
  );
  const [savedRef, setSavedRef] = useState<string | null>(
    ticket.payment_reference ?? null
  );
  const [savingRef, setSavingRef] = useState(false);
  const [refError, setRefError] = useState<string | null>(null);
  const [copiedDossier, setCopiedDossier] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  async function handleCopyTicketLink() {
    try {
      const targetUrl =
        qrPayload || (typeof window !== "undefined" ? window.location.href : "");
      if (!targetUrl) return;
      await navigator.clipboard.writeText(targetUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  }

  const qrPayload = useMemo(
    () => buildTicketQrUrl(ticket.dossier_ref, origin),
    [ticket.dossier_ref, origin]
  );

  async function handleCopyDossier() {
    try {
      await navigator.clipboard.writeText(ticket.dossier_ref);
      setCopiedDossier(true);
      setTimeout(() => setCopiedDossier(false), 2000);
    } catch {
      setCopiedDossier(false);
    }
  }

  async function handleSaveReference(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setRefError(null);

    const cleaned = paymentRefInput.trim();
    if (!cleaned) {
      setRefError("Veuillez saisir la référence reçue par SMS Mixx.");
      return;
    }

    setSavingRef(true);
    const ok = await updateTicketPaymentReference(ticket.dossier_ref, cleaned);
    setSavingRef(false);

    if (ok) {
      setSavedRef(cleaned);
    } else {
      setRefError("Impossible d'enregistrer la référence pour le moment.");
    }
  }

  const statusConfig =
    ticket.status === "active"
      ? {
          label: "Billet valide · Payé",
          classes: "bg-[#e9f9e6] text-[#0d6e00] border-[#5ac244]/40",
        }
      : ticket.status === "used"
      ? {
          label: "Déjà scanné · Utilisé",
          classes: "bg-[#f0f2f5] text-[#504535] border-[#e2e6ea]",
        }
      : {
          label: "En attente de validation",
          classes: "bg-[#ffdea9]/45 text-[#7d5800] border-[#d49b24]/40",
        };

  return (
    <div className="min-h-screen bg-[#f7f9ff] py-8 px-5 print:min-h-0 print:bg-white print:p-0">
      <div className="max-w-xl mx-auto space-y-5 print:max-w-none print:space-y-0">
        {/* Barre supérieure (masquée à l'impression) */}
        <div className="flex items-center justify-between gap-3 print:hidden">
          <Link
            href="/"
            className="text-sm font-semibold text-[#504535] hover:text-[#d49b24] transition"
          >
            ← Retour aux événements
          </Link>

          <span
            className={`px-3 py-1 rounded-full text-xs font-bold border ${statusConfig.classes}`}
          >
            {statusConfig.label}
          </span>
        </div>

        {/* Carte du billet électronique (zone imprimée) */}
        <article className="bg-white rounded-2xl border border-[#e8ecef] p-6 shadow-xs space-y-6 print:rounded-xl print:border-[#d0d5dd] print:shadow-none print:p-6">
          {/* En-tête billet */}
          <div className="border-b border-dashed border-[#e2e6ea] pb-5 flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#d49b24]">
                YOLO Événements · Billet électronique
              </p>
              <h1 className="text-2xl font-extrabold text-[#161c23] leading-tight">
                {eventTitle}
              </h1>
              <div className="space-y-0.5 text-sm text-[#6c727a]">
                {eventDate && <p>🗓️ {eventDate}</p>}
                <p>
                  📍 {eventVenue ? `${eventVenue} · ` : ""}
                  {eventCity}
                </p>
              </div>
            </div>

            <span className="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#ffdea9]/40 text-[#7d5800]">
              {eventCategory}
            </span>
          </div>

          {/* Alerte de sauvegarde avant fermeture (masquée à l'impression) */}
          <div className="p-3.5 rounded-xl bg-red-100 border border-red-200 text-xs text-red-900 space-y-2 print:hidden">
            <p className="font-bold">
              ⚠️ Sauvegardez ce billet avant de fermer la page
            </p>
            <p className="text-[#504535] leading-relaxed">
              Enregistrez-le en PDF, faites une capture d&apos;écran ou copiez le lien de
              cette page pour pouvoir le présenter à l&apos;entrée.
            </p>
            <button
              type="button"
              onClick={handleCopyTicketLink}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#e2e6ea] text-xs font-bold text-[#161c23] hover:border-[#d49b24] transition"
            >
              {copiedLink ? "Lien du billet copié ✓" : "Copier le lien de mon billet"}
            </button>
          </div>

          {/* Zone QR Code + identifiants de contrôle */}
          <div className="flex flex-col items-center justify-center py-4 px-5 rounded-2xl bg-[#f7f9ff] border border-[#e8ecef] space-y-3 print:bg-white">
            <div className="p-3 bg-white rounded-xl border border-[#e8ecef]">
              {qrPayload ? (
                <QRCodeSVG
                  value={qrPayload}
                  size={196}
                  level="M"
                  bgColor="#ffffff"
                  fgColor="#161c23"
                />
              ) : (
                <div className="w-[196px] h-[196px] flex items-center justify-center text-xs text-[#6c727a]">
                  QR code indisponible
                </div>
              )}
            </div>

            <div className="text-center space-y-1">
              <div className="flex items-center justify-center gap-2">
                <p className="text-xs font-semibold text-[#6c727a]">
                  Dossier :{" "}
                  <span className="font-mono text-sm font-bold text-[#161c23]">
                    {ticket.dossier_ref}
                  </span>
                </p>
                <button
                  type="button"
                  onClick={handleCopyDossier}
                  className="px-2 py-0.5 rounded-md bg-white border border-[#e2e6ea] text-[11px] font-bold text-[#161c23] hover:border-[#d49b24] transition print:hidden"
                >
                  {copiedDossier ? "Copié ✓" : "Copier"}
                </button>
              </div>

              <p className="text-[11px] font-mono text-[#6c727a]">
                Token de contrôle : {ticket.scan_token}
              </p>
            </div>
          </div>

          {/* Informations détaillées du billet (imprimées sur le reçu) */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="p-3.5 rounded-xl bg-[#fafafa] border border-[#e8ecef] print:bg-white">
              <dt className="text-xs text-[#6c727a]">Détenteur du billet</dt>
              <dd className="font-bold text-[#161c23] mt-0.5">
                {ticket.holder_name}
              </dd>
            </div>

            <div className="p-3.5 rounded-xl bg-[#fafafa] border border-[#e8ecef] print:bg-white">
              <dt className="text-xs text-[#6c727a]">Formule & accès</dt>
              <dd className="font-bold text-[#161c23] mt-0.5">
                {ticketTypeName} · {personsCount}{" "}
                {personsCount > 1 ? "personnes" : "personne"}
              </dd>
            </div>

            <div className="p-3.5 rounded-xl bg-[#fafafa] border border-[#e8ecef] print:bg-white">
              <dt className="text-xs text-[#6c727a]">Montant</dt>
              <dd className="font-extrabold text-[#161c23] mt-0.5">
                {ticket.amount_fcfa.toLocaleString("fr-FR")} FCFA
              </dd>
            </div>

            <div className="p-3.5 rounded-xl bg-[#fafafa] border border-[#e8ecef] print:bg-white">
              <dt className="text-xs text-[#6c727a]">Statut du billet</dt>
              <dd className="font-bold text-[#161c23] mt-0.5">
                {statusConfig.label}
              </dd>
            </div>
          </dl>

          {/* Formulaire de référence Mixx (masqué à l'impression) */}
          {ticket.status === "pending" && (
            <form
              onSubmit={handleSaveReference}
              className="p-4 rounded-xl bg-[#ffdea9]/20 border border-[#d49b24]/35 space-y-2.5 print:hidden"
            >
              <label
                htmlFor="paymentRef"
                className="block text-xs font-bold text-[#7d5800]"
              >
                Déjà effectué le dépôt Mixx ? Renseignez la référence du SMS
              </label>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="paymentRef"
                  type="text"
                  value={paymentRefInput}
                  onChange={(e) => setPaymentRefInput(e.target.value)}
                  placeholder="Ex. MP261130.1605.A12345"
                  className="flex-1 h-10 px-3 rounded-xl bg-white border border-[#e2e6ea] text-sm text-[#161c23] focus:outline-none focus:border-[#d49b24]"
                />
                <button
                  type="submit"
                  disabled={savingRef}
                  className="px-4 h-10 rounded-xl bg-[#d49b24] text-white text-xs font-bold hover:brightness-95 disabled:opacity-60 transition shrink-0"
                >
                  {savingRef ? "Enregistrement..." : "Enregistrer"}
                </button>
              </div>

              {refError && (
                <p className="text-xs font-medium text-red-600">{refError}</p>
              )}

              {savedRef && !refError && (
                <p className="text-xs font-semibold text-[#0d6e00]">
                  Référence enregistrée :{" "}
                  <span className="font-mono">{savedRef}</span>
                </p>
              )}
            </form>
          )}

          {/* Mention pied de billet visible sur le PDF / papier */}
          <div className="pt-3 border-t border-[#e8ecef] text-[11px] text-[#6c727a] space-y-1">
            <p>
              Présentez ce QR Code à l&apos;entrée de l&apos;événement (sur
              écran ou imprimé). Chaque code est personnel et à usage unique.
            </p>
          </div>

          {/* Bouton d'impression (masqué à l'impression) */}
          <button
            type="button"
            onClick={() => window.print()}
            className="w-full py-3 rounded-xl bg-[#161c23] text-white text-sm font-bold hover:opacity-95 transition print:hidden"
          >
            Imprimer ou enregistrer en PDF
          </button>
        </article>
      </div>
    </div>
  );
}