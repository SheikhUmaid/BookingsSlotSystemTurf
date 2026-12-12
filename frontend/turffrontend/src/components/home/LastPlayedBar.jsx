import { RotateCcw } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../services/auth.service";
import { dateFormatter } from "../../services/date.service";
import { SnowCap } from "./WinterOverlay";

export default function LastPlayedBar({ booking }) {
    const { isAuthenticated } = useAuth();

    if (!isAuthenticated || !booking) return null;

    const when = dateFormatter(booking.date);
    const parts = [booking.pitch?.name, booking.service?.name].filter(Boolean);
    const description = parts.join(" • ") || "Turf Session";

    return (
        <section className="mx-5 mb-4 pt-1">
            <div className="relative flex items-center justify-between gap-3 rounded-xl border border-sky-200/20 bg-surface-container px-4 pb-3 pt-4">
                <SnowCap variant="wide" />
                {/* Clock icon */}
                <div className="flex h-7 w-7 shrink-0 items-center justify-center text-on-surface-variant">
                    <span className="material-symbols-outlined text-[18px]">
                        history
                    </span>
                </div>

                {/* Session info */}
                <div className="min-w-0 flex-1">
                    <p className="font-['Space_Grotesk'] text-[9px] font-semibold uppercase tracking-widest text-on-surface-variant">
                        Last Played {when}
                    </p>
                    <p className="truncate font-['Hanken_Grotesk'] text-xs font-medium text-white">
                        {description}
                    </p>
                </div>

                {/* Rebook button */}
                <Link
                    to="/book"
                    className="flex shrink-0 items-center gap-1 rounded-lg border border-white/[0.09] px-2.5 py-1.5 font-['Space_Grotesk'] text-[10px] font-bold uppercase tracking-wider text-emerald-400 transition hover:border-emerald-400/30 hover:bg-emerald-400/[0.06]"
                >
                    <RotateCcw size={12} strokeWidth={2} />
                    Rebook
                </Link>
            </div>
        </section>
    );
}

