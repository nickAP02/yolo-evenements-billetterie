"use client";

import { useMemo, useState } from "react";
import { DbEvent } from "@/lib/supabase";
import { Navbar } from "@/app/components/Navbar";
import { EventCard } from "@/app/components/EventCard";
import Image from "next/image";

interface CatalogClientProps {
  initialEvents: DbEvent[];
}

export function CatalogClient({ initialEvents }: CatalogClientProps) {
  // État pour la barre de recherche et le filtre de ville
  const [searchQuery, setSearchQuery] = useState("");
  // État pour la ville sélectionnée dans le filtre par défaut "Lomé"
  const [selectedCity, setSelectedCity] = useState("Lomé");

  // Filtrage des événements en fonction de la recherche et de la ville sélectionnée
  const filteredEvents = useMemo(() => {

    return initialEvents.filter((item) => {
      // Vérifie si l'événement correspond à la ville sélectionnée et à la requête de recherche
      const matchesCity =
        selectedCity === "Toutes" || item.city === selectedCity;

      // Critère de recherche insensible à la casse et aux espaces
      const q = searchQuery.trim().toLowerCase();

      // Vérifie si l'événement correspond à la requête de recherche dans le titre, le lieu ou la catégorie
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.venue.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.date_label.toLowerCase().includes(q);

      // Vérifier si le critère de recherche est placé sur le type de ticket d'un évènement
      const matchesTicketType = (item.ticket_types ?? []).some((type) =>
        type.name.toLowerCase().includes(q)
      );
      
      return matchesCity || matchesQuery || matchesTicketType;
    });
  }, [initialEvents, searchQuery, selectedCity]);

  const LOGO_SRC = "/images/yolo-logo.png";

  const [logoFailed, setLogoFailed] = useState(false);
  

  return (
    <div className="min-h-screen flex flex-col bg-[#f7f9ff]">
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedCity={selectedCity}
        onCityChange={setSelectedCity}
      />

      <main
        id="catalogue"
        className="flex-1 max-w-6xl w-full mx-auto px-5 py-8 space-y-7"
      >
        <section className="space-y-1.5">
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#161c23]">
            Événements à l&apos;affiche - chez YOLO Événements
          </h1>
          <p className="text-sm text-[#6c727a]">
            Choisissez votre événement et réservez votre pass en quelques
            secondes.
          </p>
        </section>

        {filteredEvents.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#e8ecef] p-8 text-center text-sm text-[#6c727a]">
            Aucun événement trouvé pour ce filtre.
          </div>
        ) : (
          <section
            aria-label="Liste des événements"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {filteredEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
              />
            ))}
          </section>
        )}

        <section
          id="infos"
          className="rounded-2xl bg-white border border-[#e8ecef] px-6 py-4 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-full bg-[#e9f9e6] text-[#5ac244] flex items-center justify-center font-bold">
              ✓
            </span>
            <div>
              <p className="text-sm font-bold text-[#161c23]">
                Paiement sécurisé et instantané au Togo
              </p>
              <p className="text-xs text-[#6c727a]">
                Validation directe via Mixx by Yas. Reçu
                et e-ticket avec QR Code instantanés.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer
        id="contact"
        className="bg-white border-t border-[#e8ecef] mt-8"
      >
        <div className="max-w-6xl mx-auto px-5 py-7 flex flex-wrap items-center justify-between gap-4 text-xs text-[#6c727a]">
          <div className="space-y-1 max-w-sm">
            {!logoFailed ? (
            <Image
              width={48}
              height={48}
              src={LOGO_SRC}
              alt="Logo YOLO Événements"
              onError={() => setLogoFailed(true)}
              className="h-15 w-auto max-w-[500px] rounded-lg object-contain bg-[#ffdea9]/20 px-1.5"
            />
          ) : (
            <div className="w-12 h-9 rounded-lg bg-[#ffdea9]/40 border border-[#d49b24]/30 flex items-center justify-center text-xs font-extrabold text-[#7d5800]">
              YOLO
            </div>
          )}
            <p className="font-bold text-sm text-[#d49b24]">YOLO Événements</p>
            <p>
              La billetterie officielle des événements de YOLO Événements, Togo.
              Réservez vos tickets en toute simplicité.
            </p>
            <p>📍 Lomé, Togo</p>
          </div>

          <div className="flex items-center gap-5">
            <a href="#catalogue" className="hover:text-[#161c23]">
              Événements
            </a>
            <a href="#infos" className="hover:text-[#161c23]">
              À propos
            </a>
            <a
              href="https://wa.me/22870673232"
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-2 rounded-lg bg-[#e9f9e6] text-[#0d6e00] font-semibold"
            >
             Ecrivez-nous sur WhatsApp
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}