"use client";

import Image from "next/image";
import { useState } from "react";

interface NavbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedCity: string;
  onCityChange: (value: string) => void;
}
const LOGO_SRC = "/images/yolo-logo.png";

export function Navbar({
  searchQuery,
  onSearchChange,
  selectedCity,
  onCityChange,
}: NavbarProps) {

  const [logoFailed, setLogoFailed] = useState(false);
  
  return (
    <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-[#e8ecef]">
      <div className="max-w-6xl mx-auto px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        {/* Logo & Marque YOLO Événements */}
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

        {/* Filtre de ville + Barre de recherche */}
        <div className="flex items-center gap-2.5 flex-1 max-w-xl">
          <div className="relative">
            <select
              aria-label="Sélectionner une ville"
              value={selectedCity}
              onChange={(e) => onCityChange(e.target.value)}
              className="h-10 pl-3 pr-7 rounded-xl bg-[#fafafa] border border-[#e2e6ea] text-sm font-medium text-[#161c23] focus:outline-none focus:border-[#d49b24] transition"
            >
              <option value="Lomé">📍 Lomé</option>
              <option value="Toutes">Toutes</option>
            </select>
          </div>

          <div className="relative flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Festival, lieu..."
              className="w-full h-10 px-3.5 rounded-xl bg-[#fafafa] border border-[#e2e6ea] text-sm text-[#161c23] placeholder:text-[#6c727a] focus:outline-none focus:border-[#d49b24] transition"
            />
          </div>
        </div>

        {/* Navigation & Bouton WhatsApp */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#504535]">
          <a href="#catalogue" className="hover:text-[#d49b24] transition">
            Événements
          </a>
          <a href="#infos" className="hover:text-[#d49b24] transition">
            À propos
          </a>
          <a
            href="https://wa.me/22870673232"
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-2 rounded-lg bg-[#e9f9e6] text-[#0d6e00] border border-[#5ac244]/30 font-semibold hover:brightness-95 transition"
          >
            WhatsApp
          </a>
        </nav>
      </div>
    </header>
  );
}