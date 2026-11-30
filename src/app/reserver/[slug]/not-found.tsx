import Link from "next/link";

const SUPPORT_WHATSAPP_URL =
  "https://wa.me/22870673232?text=Bonjour%20YOLO%20%C3%89v%C3%A9nements%2C%20je%20n%27arrive%20pas%20%C3%A0%20acc%C3%A9der%20%C3%A0%20la%20page%20de%20r%C3%A9servation%20d%27un%20%C3%A9v%C3%A9nement.";

export default function ReservationNotFoundPage() {
  return (
    <div className="min-h-screen bg-[#f7f9ff] py-10 px-5 flex items-center justify-center">
      <div className="max-w-md w-full bg-white rounded-2xl border border-[#e8ecef] p-6 shadow-xs text-center space-y-5">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-[#ffdea9]/45 text-[#7d5800] flex items-center justify-center text-xl font-extrabold">
          !
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#d49b24]">
            YOLO Événements
          </p>
          <h1 className="text-2xl font-extrabold text-[#161c23]">
            Événement introuvable
          </h1>
          <p className="text-sm text-[#6c727a] leading-relaxed">
            Cet événement n&apos;existe plus, la billetterie est fermée ou le
            lien de réservation est invalide. Consultez les événements
            disponibles ou contactez notre équipe.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 pt-1">
          <Link
            href="/"
            className="w-full py-3 px-4 rounded-xl bg-[#161c23] text-white text-sm font-bold hover:opacity-95 transition"
          >
            Voir tous les événements
          </Link>

          <a
            href={SUPPORT_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 px-4 rounded-xl bg-[#e9f9e6] border border-[#5ac244]/40 text-[#0d6e00] text-sm font-bold hover:brightness-95 transition"
          >
            Contacter le support sur WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}