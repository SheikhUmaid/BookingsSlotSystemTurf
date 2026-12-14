import { Clock, MapPin, Phone } from "lucide-react";
import { useVenue } from "../../hooks/useVenue";
import { SnowCap } from "./WinterOverlay";

export default function VenueInfo() {
    const { venue, venueName } = useVenue();

    const address = venue?.full_address || venue?.address;
    const hours = venue?.opening_hours;
    const phone = venue?.phone;
    const directionsUrl =
        venue?.directions_url ||
        (address
            ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
            : null);

    if (!address && !hours && !phone) return null;

    return (
        <section className="px-5 mb-6">
            <div className="mb-3 flex items-center justify-between">
                <span className="font-['Space_Grotesk'] text-[11px] font-semibold uppercase tracking-widest text-slate-600">
                    Venue Details
                </span>
                {directionsUrl && (
                    <a
                        href={directionsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-['Space_Grotesk'] text-[11px] font-semibold uppercase tracking-wider text-emerald-700 hover:underline"
                    >
                        Get Directions
                    </a>
                )}
            </div>

            <div className="relative space-y-2.5 rounded-xl border border-sky-200 bg-white p-4 pt-5 shadow-sm shadow-slate-900/5">
                <SnowCap variant="wide" />
                <p className="font-['Space_Grotesk'] text-sm font-bold text-slate-900">
                    {venueName}
                </p>

                {address && (
                    <div className="flex items-start gap-2 text-xs text-slate-600">
                        <MapPin size={14} className="mt-0.5 shrink-0 text-emerald-600" />
                        <span className="font-['Hanken_Grotesk'] leading-relaxed">{address}</span>
                    </div>
                )}

                {hours && (
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                        <Clock size={14} className="shrink-0 text-emerald-600" />
                        <span className="font-['Hanken_Grotesk']">{hours}</span>
                    </div>
                )}

                {phone && (
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                        <Phone size={14} className="shrink-0 text-emerald-600" />
                        <a
                            href={`tel:${phone}`}
                            className="font-['Hanken_Grotesk'] hover:text-slate-900"
                        >
                            {phone}
                        </a>
                    </div>
                )}
            </div>
        </section>
    );
}
