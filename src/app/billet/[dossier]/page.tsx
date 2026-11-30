import { Suspense } from "react";
import { notFound } from "next/navigation";
import { fetchTicketByDossier } from "@/lib/supabase";
import { TicketQrCard } from "@/app/components/TicketQrCard";

interface TicketPageProps {
  params: Promise<{ dossier: string }>;
}

async function TicketLoader({
  paramsPromise,
}: {
  paramsPromise: Promise<{ dossier: string }>;
}) {
  const { dossier } = await paramsPromise;
  const ticket = await fetchTicketByDossier(dossier);

  if (!ticket) {
    notFound();
  }

  return <TicketQrCard ticket={ticket} />;
}

export default function TicketDossierPage({ params }: TicketPageProps) {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Chargement du billet...</div>}>
      <TicketLoader paramsPromise={params} />
    </Suspense>
  );
}