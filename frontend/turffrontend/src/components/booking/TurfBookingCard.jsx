import { MapPin, Navigation, Phone } from "lucide-react";
import { useVenue } from "../../hooks/useVenue";

export default function TurfBookingCard() {
  const { venue, venueName } = useVenue();

  return (
    <section className="relative w-full overflow-hidden bg-white border-b border-slate-200 shadow-xs">
      <div className="relative w-full h-40 overflow-hidden">
        {/* Stadium background image */}
        <img
          alt={`${venueName} turf`}
          className="w-full h-full object-cover object-center"
          src="https://lh3.googleusercontent.com/aida-public/AB6AXuCd7-AZ52XPVXBpoSexcVVphhCQhIPv4i32Qm3Xu7bgh9eT_q_jC_gBlZiK_ov5m3cnfjoGQey1wj0IEKFKGTyxbXxJiCFkQuQ_5B4kVWUPPAqht86K6xgzadjNGJyPj6FgLHoGmkHS1WqcF-VikQUBt-wb68OnIZSIFZCOL6laZ_evfxufqjkBp51m_TgROLb22aotILp43wOS609xAiuYTDeEG6quYyUtlVqCoVV8TQiflydaR90LBw"
        />

        {/* Gradient overlay keeping hero title crisp over photo */}
        <div className="absolute inset-0 bg-linear-to-t from-slate-950/90 via-slate-950/55 to-slate-950/20" />

        {/* Venue badge */}
        {venue?.tagline && (
          <div className="absolute top-2.5 left-4 flex items-center gap-1.5">
            <span className="px-2.5 py-0.5 rounded-full bg-white/90 backdrop-blur-md text-[10px] font-label-caps font-bold uppercase tracking-wider text-emerald-700 border border-emerald-200 flex items-center gap-1 shadow-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              {venue.tagline}
            </span>
          </div>
        )}

        {/* Venue name and hours */}
        <div className="absolute bottom-2.5 left-4 right-4">
          <div className="text-[11px] text-slate-200 font-semibold uppercase tracking-[0.14em] flex items-center gap-1.5 mb-1">
            <span>Reserve a Pitch</span>
            {venue?.opening_hours && (
              <>
                <span>•</span>
                <span className="truncate normal-case tracking-normal font-medium">{venue.opening_hours}</span>
              </>
            )}
          </div>

          <h1
            className="line-clamp-2 break-words font-['Barlow_Condensed'] text-[30px] sm:text-[34px] font-bold uppercase tracking-wide text-white leading-[0.95]"
            title={venueName}
          >
            {venueName}
          </h1>
        </div>
      </div>

      {/* Location & directions */}
      {venue?.full_address && (
        <div className="flex items-center gap-3 px-4 py-3 bg-white">
          <MapPin size={16} className="shrink-0 text-emerald-600" />
          <p className="min-w-0 flex-1 text-xs leading-snug text-slate-600 line-clamp-2">
            {venue.full_address}
          </p>

          {venue.phone && (
            <a
              href={`tel:${venue.phone.replace(/\s+/g, "")}`}
              aria-label={`Call ${venueName}`}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
            >
              <Phone size={14} />
            </a>
          )}

          {venue.directions_url && (
            <a
              href={venue.directions_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-100"
            >
              <Navigation size={12} />
              Directions
            </a>
          )}
        </div>
      )}
    </section>
  );
}
