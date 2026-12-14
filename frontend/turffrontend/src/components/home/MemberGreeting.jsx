import { useAuth } from "../../services/auth.service";
import { useVenue } from "../../hooks/useVenue";

// Returns greeting based on current hour
function getGreeting() {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
}

export default function MemberGreeting({ name }) {
    const { isAuthenticated } = useAuth();
    const { venueName } = useVenue();
    const displayName = isAuthenticated && name ? name : "Player";

    return (
        <section className="px-5 pb-3">
            <p className="mb-1 font-['Space_Grotesk'] text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                {venueName} • Player Portal
            </p>

            <div className="flex items-center justify-between gap-3">
                <h2 className="font-['Space_Grotesk'] text-[20px] font-bold leading-tight tracking-tight text-slate-900">
                    {getGreeting()}, {displayName}.
                </h2>

                {isAuthenticated && (
                    <span className="flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-['Space_Grotesk'] text-[9px] font-bold uppercase tracking-widest text-emerald-700">
                        <span className="material-symbols-outlined text-[11px]">
                            verified
                        </span>
                        Member
                    </span>
                )}
            </div>
        </section>
    );
}

