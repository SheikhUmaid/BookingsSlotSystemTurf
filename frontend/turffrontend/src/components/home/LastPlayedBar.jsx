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
            <div className="relative flex items-center justify-between gap-3 rounded-xl border border-sky-200 bg-white px-4 pb-3 pt-4 shadow-sm shadow-slate-900/5">
                <SnowCap variant="wide" />
                {/* Clock icon */}
                <div className="flex h-7 w-7 shrink-0 items-center justify-center text-slate-500">
                    <span className="material-symbols-outlined text-[18px]">
                        history
                    </span>
                </div>

                {/* Session info */}
                <div className="min-w-0 flex-1">
                    <p className="font-['Space_Grotesk'] text-[9px] font-semibold uppercase tracking-widest text-slate-500">
                        Last Played {when}
                    </p>
                    <p className="truncate font-['Hanken_Grotesk'] text-xs font-semibold text-slate-900">
                        {description}
                    </p>
                </div>

                {/* Rebook button */}
                <Link
                    to="/book"
                    className="flex shrink-0 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 font-['Space_Grotesk'] text-[10px] font-bold uppercase tracking-wider text-emerald-700 transition hover:bg-emerald-100"
                >
                    <RotateCcw size={12} strokeWidth={2} />
                    Rebook
                </Link>
            </div>
        </section>
    );
}

