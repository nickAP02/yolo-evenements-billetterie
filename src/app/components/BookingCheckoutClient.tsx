"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createOrReusePendingTicket,
  type DbEvent,
  type DbTypeTicket,
} from "@/lib/supabase";
import Image from "next/image";

interface BookingCheckoutClientProps {
  event: DbEvent;
}

const FALLBACK_POSTER = "/images/yolo-logo.jpg";
const MIXX_OPERATOR_LOGO = "/images/mixx-operator-logo.png";

export function BookingCheckoutClient({ event }: BookingCheckoutClientProps) {
  const router = useRouter();
  const isSubmittingRef = useRef(false);

  const ticketTypes: DbTypeTicket[] = event.ticket_types ?? [];
  const [selectedTypeId, setSelectedTypeId] = useState<string>(
    ticketTypes[0]?.id ?? ""
  );
  const [holderName, setHolderName] = useState("");
  const [holderPhone, setHolderPhone] = useState("");
  const [operator, setOperator] = useState<"mixx">("mixx");
  const [mixxLogoError, setMixxLogoError] = useState(false);
  const [posterSrc, setPosterSrc] = useState(event.image_url || FALLBACK_POSTER);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedTicket =
    ticketTypes.find((type) => type.id === selectedTypeId) ?? null;

  const amountFcfa = selectedTicket ? selectedTicket.price_fcfa : event.price_fcfa;
  const personsCount = selectedTicket ? selectedTicket.persons_count : 1;

  // Nettoyage du numéro saisi pour constituer le code USSD : *145*1*Montant*Numéro#
  const cleanedPhone = holderPhone.replace(/\s+/g, "").trim();
  const ussdCode = `*145*1*${amountFcfa}*70673232#`;

  const [copiedUssd, setCopiedUssd] = useState(false);
  const [hasCopiedUssd, setHasCopiedUssd] = useState(false);

  const hasSelectedTicketType =
  ticketTypes.length === 0 || Boolean(selectedTypeId);

  const isFormReady = hasSelectedTicketType && holderName.trim().length > 0 && cleanedPhone.length > 0 && hasCopiedUssd;

  async function copyUssdToClipboard(code: string): Promise<boolean> {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(code);
        return true;
      }

      const textarea = document.createElement("textarea");
      textarea.value = code;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }

  async function handleCopyUssd() {
    const ok = await copyUssdToClipboard(ussdCode);
    if (ok) {
      setCopiedUssd(true);
      setHasCopiedUssd(true);
      window.setTimeout(() => setCopiedUssd(false), 2000);
    } else {
      setCopiedUssd(false);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!isFormReady) {
      setErrorMessage(
        "Veuillez remplir tous les champs et payez avant de continuer."
      );
      return;
    }
    if (isSubmittingRef.current) return;

    setErrorMessage(null);

    if (!holderName.trim() || !cleanedPhone) {
      setErrorMessage(
        "Veuillez renseigner votre nom complet et votre numéro mobile."
      );
      return;
    }

    try {
      isSubmittingRef.current = true;
      setSubmitting(true);

      const createdTicket = await createOrReusePendingTicket({
        event_id: event.id,
        ticket_type_id: selectedTicket ? selectedTicket.id : null,
        holder_name: holderName,
        holder_phone: cleanedPhone,
        operator,
        amount_fcfa: amountFcfa,
      });

      router.replace(`/billet/${createdTicket.dossier_ref}`);
    } catch (err) {
      isSubmittingRef.current = false;
      setSubmitting(false);
      const msg =
        err instanceof Error
          ? err.message
          : "Impossible d'enregistrer la réservation pour le moment.";
      setErrorMessage(msg);
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f9ff] py-8 px-5">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="text-sm font-semibold text-[#504535] hover:text-[#d49b24] transition"
          >
            ← Retour au catalogue
          </Link>
          <span className="text-xs font-bold uppercase tracking-wider text-[#d49b24]">
            Paiement Mobile Money
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Colonne gauche : récapitulatif de l'événement */}
          <section className="lg:col-span-5 bg-white rounded-2xl border border-[#e8ecef] overflow-hidden shadow-xs">
            <div className="h-56 w-full bg-[#eef4fd] overflow-hidden">
              <Image
                width={400}
                height={200}
                src={posterSrc}
                alt={`Affiche de ${event.title}`}
                onError={() => setPosterSrc(FALLBACK_POSTER)}
                className="h-full w-full object-cover"
                loading="eager"
              />
            </div>

            <div className="p-5 space-y-3">
              <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-[#ffdea9]/40 text-[#7d5800]">
                {event.category}
              </span>

              <h1 className="text-2xl font-extrabold text-[#161c23]">
                {event.title}
              </h1>

              <div className="space-y-1.5 text-sm text-[#6c727a]">
                <p>🗓️ {event.date_label}</p>
                <p>📍 {event.venue}</p>
                <p>{event.city}</p>
              </div>
            </div>
          </section>

          {/* Colonne droite : choix du ticket & paiement */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 bg-white rounded-2xl border border-[#e8ecef] p-6 shadow-xs space-y-6"
          >
            {/* 1. Choix du type de ticket */}
            <div className="space-y-2.5">
              <div className="p-3.5 rounded-xl bg-red-50 border border-red text-xs text-red-600 space-y-2">
                <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-[#161c23]">
                    Après avoir effectuer le paiement, revenez ici pour cliquer sur le bouton valider le paiement
                    </p>
                </div>
              </div>
              <h2 className="text-base font-bold text-[#161c23]">
                1. Choisissez votre type de ticket
              </h2>

              {ticketTypes.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ticketTypes.map((type) => {
                    const isSelected = type.id === selectedTicket?.id;
                    return (
                      <button
                        key={type.id}
                        type="button"
                        onClick={() => setSelectedTypeId(type.id)}
                        className={`text-left p-4 rounded-xl border transition ${
                          isSelected
                            ? "border-[#d49b24] bg-[#ffdea9]/25 ring-2 ring-[#d49b24]/30"
                            : "border-[#e2e6ea] bg-[#fafafa] hover:border-[#d49b24]/50"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sm text-[#161c23]">
                            {type.name}
                          </span>
                          <span className="text-xs font-semibold text-[#7d5800]">
                            {type.persons_count}{" "}
                            {type.persons_count > 1 ? "pers." : "pers."}
                          </span>
                        </div>
                        <p className="mt-1.5 text-base font-extrabold text-[#161c23]">
                          {type.price_fcfa.toLocaleString("fr-FR")} FCFA
                        </p>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 rounded-xl border border-[#e2e6ea] bg-[#fafafa] flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#161c23]">
                    Ticket standard (1 personne)
                  </span>
                  <span className="text-base font-extrabold text-[#161c23]">
                    {event.price_fcfa.toLocaleString("fr-FR")} FCFA
                  </span>
                </div>
              )}
            </div>

            {/* 2. Coordonnées du participant */}
            <div className="space-y-3">
              <h2 className="text-base font-bold text-[#161c23]">
                2. Informations du détenteur du billet
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="holderName"
                    className="block text-xs font-semibold text-[#504535]"
                  >
                    Nom complet
                  </label>
                  <input
                    id="holderName"
                    type="text"
                    required
                    value={holderName}
                    onChange={(e) => setHolderName(e.target.value)}
                    placeholder="Ex. Kossi Mensah"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#fafafa] border border-[#e2e6ea] text-sm text-[#161c23] focus:outline-none focus:border-[#d49b24]"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="holderPhone"
                    className="block text-xs font-semibold text-[#504535]"
                  >
                    Numéro mobile (Mixx)
                  </label>
                  <input
                    id="holderPhone"
                    type="tel"
                    required
                    value={holderPhone}
                    onChange={(e) => setHolderPhone(e.target.value)}
                    placeholder="Ex. 90 52 79 82"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#fafafa] border border-[#e2e6ea] text-sm text-[#161c23] focus:outline-none focus:border-[#d49b24]"
                  />
                </div>
              </div>
            </div>

            {/* 3. Opérateur Mobile Money & code USSD */}
            <div className="space-y-3">
              <h2 className="text-base font-bold text-[#161c23]">
                3. Mode de paiement Mobile Money
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setOperator("mixx");
                    handleCopyUssd();
                    window.location.href = `tel:${encodeURIComponent(ussdCode)}`;
                  }}
                  className={`w-full py-3 px-4 rounded-xl border text-sm font-bold transition flex items-center justify-center gap-2.5 ${
                    operator === "mixx"
                      ? "border-[#5ac244] bg-[#e9f9e6] text-[#0d6e00]"
                      : "border-[#e2e6ea] bg-[#fafafa] text-[#161c23]"
                  }`}
                >
                  {!mixxLogoError && (
                    <Image
                      width={28}
                      height={28}
                      src={MIXX_OPERATOR_LOGO}
                      alt="Logo Mixx by Yas"
                      onError={() => setMixxLogoError(true)}
                      className="h-7 w-7 rounded-md object-contain shrink-0"
                    />
                  )}
                  <span>Mixx by Yas</span>
                </button>
              </div>
            </div>

            {errorMessage && (
              <p className="text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-xl p-3">
                {errorMessage}
              </p>
            )}

            {/* Récapitulatif & bouton de validation */}
            <div className="pt-4 border-t border-[#e8ecef] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="block text-xs text-[#6c727a]">
                  Total à régler ({personsCount}{" "}
                  {personsCount > 1 ? "personnes" : "personne"})
                </span>
                <strong className="text-xl font-extrabold text-[#161c23]">
                  {amountFcfa.toLocaleString("fr-FR")} FCFA
                </strong>
              </div>

              <button
                type="submit"
                disabled={ !isFormReady || submitting}
                className="px-6 py-3 rounded-xl bg-[#5ac244] text-white text-sm font-bold hover:brightness-95 disabled:opacity-60 transition"
              >
                {submitting
                  ? "Création du ticket..."
                  : `Valider le paiement`}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}