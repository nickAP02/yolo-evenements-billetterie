"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";

interface AdminTicketItem {
  dossier_ref: string;
  scan_token: string;
  holder_name: string;
  holder_phone: string;
  amount_fcfa: number;
  payment_reference: string | null;
  status: "pending" | "active" | "used";
  scanned_at: string | null;
  created_at: string;
  events?: {
    title?: string;
    date_label?: string;
    venue?: string;
  } | null;
  ticket_types?: {
    name?: string;
    persons_count?: number;
  } | null;
}

type StatusFilter = "all" | "pending" | "active" | "used";

export default function AdminTicketsPage() {
  const [pinInput, setPinInput] = useState("");
  const [activePin, setActivePin] = useState<string | null>(null);
  const [tickets, setTickets] = useState<AdminTicketItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [refDrafts, setRefDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [busyDossier, setBusyDossier] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  async function fetchAdminTickets(pinToUse: string) {
    setLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const response = await fetch("/api/admin/tickets", {
        method: "GET",
        headers: {
          "x-admin-pin": pinToUse,
        },
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "Code PIN invalide.");
      }

      const list: AdminTicketItem[] = payload.tickets ?? [];
      setActivePin(pinToUse);
      setTickets(list);

      const initialRefs: Record<string, string> = {};
      for (const item of list) {
        initialRefs[item.dossier_ref] = item.payment_reference ?? "";
      }
      setRefDrafts(initialRefs);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Impossible de charger les billets."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handlePinSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!pinInput.trim()) return;
    await fetchAdminTickets(pinInput.trim());
  }

  async function handleStatusChange(
    dossierRef: string,
    nextStatus: "active" | "used"
  ) {
    if (!activePin) return;

    setBusyDossier(dossierRef);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const response = await fetch("/api/admin/tickets", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-pin": activePin,
        },
        body: JSON.stringify({
          dossier_ref: dossierRef,
          status: nextStatus,
          payment_reference: refDrafts[dossierRef] ?? "",
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "Erreur lors de la mise à jour.");
      }

      const updated: AdminTicketItem = payload.ticket;
      setTickets((prev) =>
        prev.map((item) =>
          item.dossier_ref === dossierRef ? { ...item, ...updated } : item
        )
      );
      setInfoMsg(
        nextStatus === "active"
          ? `Paiement validé : le billet ${dossierRef} est maintenant actif.`
          : `Billet ${dossierRef} marqué comme utilisé.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erreur de mise à jour."
      );
    } finally {
      setBusyDossier(null);
    }
  }

  const filteredTickets = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return tickets.filter((t) => {
      const matchesStatus =
        statusFilter === "all" ? true : t.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;

      return (
        t.dossier_ref.toLowerCase().includes(q) ||
        t.holder_name.toLowerCase().includes(q) ||
        t.holder_phone.toLowerCase().includes(q) ||
        (t.payment_reference ?? "").toLowerCase().includes(q) ||
        (t.events?.title ?? "").toLowerCase().includes(q)
      );
    });
  }, [tickets, statusFilter, searchTerm]);

  const counts = useMemo(() => {
    return {
      all: tickets.length,
      pending: tickets.filter((t) => t.status === "pending").length,
      active: tickets.filter((t) => t.status === "active").length,
      used: tickets.filter((t) => t.status === "used").length,
    };
  }, [tickets]);

  return (
    <div className="min-h-screen bg-[#f7f9ff] py-8 px-5">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="text-sm font-semibold text-[#504535] hover:text-[#d49b24] transition"
          >
            ← Retour au catalogue
          </Link>
          <span className="text-xs font-bold uppercase tracking-wider text-[#d49b24]">
            YOLO Événements · Vérification Admin
          </span>
        </div>

        {!activePin ? (
          <form
            onSubmit={handlePinSubmit}
            className="max-w-md mx-auto bg-white rounded-2xl border border-[#e8ecef] p-6 shadow-xs space-y-4"
          >
            <h1 className="text-xl font-extrabold text-[#161c23]">
              Accès vérification des billets
            </h1>
            <p className="text-xs text-[#6c727a] leading-relaxed">
              Entrez le code PIN administrateur pour vérifier les références Mixx
              et activer les tickets.
            </p>
            <input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Code PIN administrateur"
              className="w-full h-11 px-3.5 rounded-xl bg-[#fafafa] border border-[#e2e6ea] text-sm text-[#161c23] focus:outline-none focus:border-[#d49b24]"
            />
            {errorMsg && (
              <p className="text-xs font-semibold text-red-600">{errorMsg}</p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#161c23] text-white text-sm font-bold hover:opacity-95 disabled:opacity-60 transition"
            >
              {loading ? "Vérification..." : "Déverrouiller"}
            </button>
          </form>
        ) : (
          <div className="bg-white rounded-2xl border border-[#e8ecef] p-6 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold text-[#161c23]">
                  Vérification des billets ({filteredTickets.length})
                </h1>
                <p className="text-xs text-[#6c727a]">
                  En attente : {counts.pending} · Actifs : {counts.active} ·
                  Utilisés : {counts.used}
                </p>
              </div>

              <button
                type="button"
                onClick={() => fetchAdminTickets(activePin)}
                disabled={loading}
                className="px-4 py-2 rounded-xl bg-[#f7f9ff] border border-[#e2e6ea] text-xs font-bold text-[#161c23] hover:border-[#d49b24] transition self-start sm:self-auto"
              >
                {loading ? "Actualisation..." : "Actualiser"}
              </button>
            </div>

            <div className="flex flex-col md:flex-row gap-3">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Rechercher par dossier (YOLO-...), nom, téléphone ou réf. Mixx..."
                className="flex-1 h-10 px-3.5 rounded-xl bg-[#fafafa] border border-[#e2e6ea] text-sm text-[#161c23] focus:outline-none focus:border-[#d49b24]"
              />

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "all", label: `Tous (${counts.all})` },
                    { id: "pending", label: `En attente (${counts.pending})` },
                    { id: "active", label: `Actifs (${counts.active})` },
                    { id: "used", label: `Utilisés (${counts.used})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition ${
                      statusFilter === tab.id
                        ? "bg-[#161c23] text-white border-[#161c23]"
                        : "bg-[#fafafa] text-[#504535] border-[#e2e6ea] hover:border-[#d49b24]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl p-3">
                {errorMsg}
              </p>
            )}

            {infoMsg && (
              <p className="text-xs font-semibold text-[#0d6e00] bg-[#e9f9e6] border border-[#5ac244]/40 rounded-xl p-3">
                {infoMsg}
              </p>
            )}

            <div className="space-y-3">
              {filteredTickets.length === 0 ? (
                <p className="text-sm text-[#6c727a] bg-[#fafafa] border border-[#e8ecef] rounded-xl p-4">
                  Aucun billet ne correspond aux filtres sélectionnés.
                </p>
              ) : (
                filteredTickets.map((ticket) => {
                  const personsCount = ticket.ticket_types?.persons_count ?? 1;
                  const badgeStyle =
                    ticket.status === "active"
                      ? "bg-[#e9f9e6] text-[#0d6e00] border-[#5ac244]/40"
                      : ticket.status === "used"
                      ? "bg-[#f0f2f5] text-[#504535] border-[#e2e6ea]"
                      : "bg-[#ffdea9]/45 text-[#7d5800] border-[#d49b24]/40";

                  const badgeLabel =
                    ticket.status === "active"
                      ? "Actif"
                      : ticket.status === "used"
                      ? "Utilisé"
                      : "En attente";

                  return (
                    <div
                      key={ticket.dossier_ref}
                      className="p-4 rounded-xl border border-[#e8ecef] bg-[#fafafa] space-y-3"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="space-y-1 text-sm">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-extrabold text-[#161c23]">
                              {ticket.dossier_ref}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badgeStyle}`}
                            >
                              {badgeLabel}
                            </span>
                            <span className="text-xs font-bold text-[#161c23]">
                              {ticket.amount_fcfa.toLocaleString("fr-FR")} FCFA
                            </span>
                          </div>

                          <p className="font-bold text-[#161c23]">
                            {ticket.holder_name} ·{" "}
                            <span className="font-mono text-xs font-semibold text-[#504535]">
                              {ticket.holder_phone}
                            </span>
                          </p>

                          <p className="text-xs text-[#6c727a]">
                            {ticket.events?.title ?? "Événement YOLO"} —{" "}
                            {ticket.ticket_types?.name ?? "Standard"} ({personsCount}{" "}
                            {personsCount > 1 ? "pers." : "pers."})
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <Link
                            href={`/billet/${ticket.dossier_ref}`}
                            className="px-3 py-2 rounded-xl bg-white border border-[#e2e6ea] text-xs font-bold text-[#161c23] hover:border-[#d49b24] transition"
                          >
                            Voir ticket
                          </Link>

                          {ticket.status === "pending" && (
                            <button
                              type="button"
                              disabled={busyDossier === ticket.dossier_ref}
                              onClick={() =>
                                handleStatusChange(ticket.dossier_ref, "active")
                              }
                              className="px-4 py-2 rounded-xl bg-[#5ac244] text-white text-xs font-bold hover:brightness-95 disabled:opacity-60 transition"
                            >
                              {busyDossier === ticket.dossier_ref
                                ? "Validation..."
                                : "Valider paiement"}
                            </button>
                          )}

                          {ticket.status === "active" && (
                            <button
                              type="button"
                              disabled={busyDossier === ticket.dossier_ref}
                              onClick={() =>
                                handleStatusChange(ticket.dossier_ref, "used")
                              }
                              className="px-4 py-2 rounded-xl bg-[#161c23] text-white text-xs font-bold hover:opacity-95 disabled:opacity-60 transition"
                            >
                              {busyDossier === ticket.dossier_ref
                                ? "Mise à jour..."
                                : "Marquer utilisé"}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#e8ecef] flex flex-col sm:flex-row sm:items-center gap-2">
                        <label
                          htmlFor={`ref-${ticket.dossier_ref}`}
                          className="text-xs font-semibold text-[#504535] shrink-0"
                        >
                          Réf. Mixx :
                        </label>
                        <input
                          id={`ref-${ticket.dossier_ref}`}
                          type="text"
                          value={refDrafts[ticket.dossier_ref] ?? ""}
                          onChange={(e) =>
                            setRefDrafts((prev) => ({
                              ...prev,
                              [ticket.dossier_ref]: e.target.value,
                            }))
                          }
                          placeholder="Référence SMS Mixx"
                          className="flex-1 h-9 px-3 rounded-lg bg-white border border-[#e2e6ea] text-xs font-mono text-[#161c23]"
                        />
                        {ticket.scanned_at && (
                          <span className="text-[11px] text-[#6c727a]">
                            Scanné le{" "}
                            {new Date(ticket.scanned_at).toLocaleString("fr-FR")}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}