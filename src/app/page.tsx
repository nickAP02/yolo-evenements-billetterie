import { Suspense } from "react";
import { fetchEventsWithTicketTypes } from "@/lib/supabase";
import { CatalogClient } from "@/app/components/CatalogClient";

async function EventsLoader() {
  const events = await fetchEventsWithTicketTypes();
  return <CatalogClient initialEvents={events} />;
}

function CatalogSkeleton() {
  return (
    <div className="min-h-screen bg-[#f7f9ff] max-w-6xl mx-auto px-5 py-8 space-y-7">
      <div className="space-y-2">
        <div className="h-3 w-28 rounded bg-[#e8ecef] animate-pulse" />
        <div className="h-8 w-80 max-w-full rounded bg-[#e8ecef] animate-pulse" />
        <div className="h-4 w-96 max-w-full rounded bg-[#e8ecef] animate-pulse" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="h-80 rounded-2xl bg-white border border-[#e8ecef] p-4 space-y-4 animate-pulse"
          >
            <div className="h-40 w-full rounded-xl bg-[#eef4fd]" />
            <div className="h-5 w-3/4 rounded bg-[#e8ecef]" />
            <div className="h-3 w-1/2 rounded bg-[#e8ecef]" />
            <div className="h-3 w-2/3 rounded bg-[#e8ecef]" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <EventsLoader />
    </Suspense>
  );
}