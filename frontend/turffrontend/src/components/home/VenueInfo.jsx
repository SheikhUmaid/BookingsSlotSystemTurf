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
                <span className="font-['Space_Grotesk'] text-[11px] font-semibold uppercase tracking-widest text-[#bccac0]">
                    Venue Details
                </span>
                {directionsUrl && (
                    <a
                        href={directionsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-['Space_Grotesk'] text-[11px] font-semibold uppercase tracking-wider text-emerald-400 hover:underline"
                    >
                        Get Directions
                    </a>
                )}
            </div>

            <div className="relative space-y-2.5 rounded-xl border border-sky-200/20 bg-surface-container p-4 pt-5">
                <SnowCap variant="wide" />
                <p className="font-['Space_Grotesk'] text-sm font-bold text-white">
                    {venueName}
                </p>

                {address && (
                    <div className="flex items-start gap-2 text-xs text-on-surface-variant">
                        <MapPin size={14} className="mt-0.5 shrink-0 text-emerald-400" />
                        <span className="font-['Hanken_Grotesk'] leading-relaxed">{address}</span>
                    </div>
                )}

                {hours && (
                    <div className="flex items-center gap-2 text-xs text-on-surface-variant">
                        <Clock size={14} className="shrink-0 text-emerald-400" />
                        <span className="font-['Hanken_Grotesk']">{hours}</span>
                    </div>
                )}

                {phone && (
                    <div className="flex items-center gap-2 text-xs text-on-surface-variant">
                        <Phone size={14} className="shrink-0 text-emerald-400" />
                        <a
                            href={`tel:${phone}`}
                            className="font-['Hanken_Grotesk'] hover:text-white"
                        >
                            {phone}
                        </a>
                    </div>
                )}
            </div>
        </section>
    );
}
