import Link from "next/link";
import { DbEvent } from "@/lib/supabase";
import { useState } from "react";
import Image from "next/image";
interface EventCardProps {
  event: DbEvent;
}

const LOGO_SRC = "/images/yolo-logo.png";

export function EventCard({ event }: EventCardProps) {
  // image de l'événement ou logo par défaut si l'image n'est pas disponible
  const [imgSrc, setImgSrc] = useState(event.image_url || LOGO_SRC);

  // liste des types de tickets pour l'événement
  const ticketTypes = event.ticket_types ?? [];

  // vérifie si l'événement a plusieurs types de tickets
  const hasMultiplePrices = ticketTypes.length > 1;

  // prix de départ pour l'événement (le plus bas parmi les types de tickets)
  const startingPrice =
    ticketTypes.length > 0
      ? Math.min(...ticketTypes.map((type) => type.price_fcfa))
      : event.price_fcfa;
  return (
    <article className="event-card overflow-hidden flex flex-col">
      {/* Affiche de l'événement */}
      <div className="relative h-48 w-full bg-[#eef4fd] overflow-hidden">
        <Image
          width={400}
          height={200}
          src={imgSrc}
          alt={event.title}
          onError={() => setImgSrc(LOGO_SRC)}
          className="w-full h-full object-cover"
        />
      </div>

      {/* Contenu de la carte */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <h3 className="text-lg font-bold text-[#161c23] leading-snug">
            {event.title}
          </h3>
          <p className="text-xs text-[#6c727a]">🗓️ {event.date_label}</p>
          <p className="text-xs text-[#6c727a]">📍 {event.venue}</p>
        </div>

        <div className="pt-3 border-t border-[#f0f2f5]">
          {ticketTypes.length > 0 && (
            <div className="w-full space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6c727a]">
                Tickets disponibles pour cet événement
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                {ticketTypes.map((type) => (
                  <span
                    key={type.id}
                    className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#ffdea9]/35 text-[#7d5800] border border-[#d49b24]/25 leading-snug"
                  >
                    {type.name} · {type.price_fcfa.toLocaleString("fr-FR")} FCFA
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      {/* Pied de carte : prix à partir de + accès réservation */}
      <div className="px-4 py-3.5 bg-[#fafafa] border-t border-[#e8ecef] flex items-center justify-between gap-3">
        <div>
          <span className="block text-[11px] font-medium text-[#6c727a]">
            {hasMultiplePrices ? "À partir de" : "Tarif"}
          </span>
          <strong className="text-base font-extrabold text-[#161c23]">
            {startingPrice.toLocaleString("fr-FR")} FCFA
          </strong>
        </div>

        <Link
          href={`/reserver/${event.slug}`}
          className="px-4 py-2 rounded-xl bg-[#d49b24] text-white text-sm font-bold hover:brightness-95 transition shrink-0"
        >
          Réserver →
        </Link>
        </div>
      </div>
    </article>
  );
}