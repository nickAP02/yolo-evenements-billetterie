import { Suspense } from "react";
import { notFound } from "next/navigation";
import { fetchEventBySlug } from "@/lib/supabase";
import { BookingCheckoutClient } from "@/app/components/BookingCheckoutClient";
import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const event = await fetchEventBySlug(slug);

  if (!event) {
    return { title: "Événement introuvable · YOLO Événements" };
  }

  return {
    title: `Réserver — ${event.title} · YOLO Événements`,
    description: `${event.date_label} à ${event.venue} (${event.city}). À partir de ${event.price_fcfa.toLocaleString("fr-FR")} FCFA.`,
    openGraph: {
      title: `${event.title} — YOLO Événements`,
      images: event.image_url ? [event.image_url] : [],
    },
  };
}

interface ReservePageProps {
  params: Promise<{ slug: string }>;
}

async function EventBookingLoader({
  paramsPromise,
}: {
  paramsPromise: Promise<{ slug: string }>;
}) {
  const { slug } = await paramsPromise;
  const event = await fetchEventBySlug(slug);

  if (!event) {
    notFound();
  }

  return <BookingCheckoutClient event={event} />;
}

export default function ReserveEventPage({ params }: ReservePageProps) {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Chargement de l&apos;événement...</div>}>
      <EventBookingLoader paramsPromise={params} />
    </Suspense>
  );
}