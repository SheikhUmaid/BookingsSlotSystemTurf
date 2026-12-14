
import { useState } from "react";
import BuiltByZinth from "../shared/BuiltByZinth";

export default function ProfileFooter({ onLogout }) {
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    function handleLogout() {
        const confirmed = window.confirm(
            "End your current session on this device?"
        );

        if (!confirmed) return;

        if (onLogout) {
            onLogout();
            return;
        }

        setIsLoggingOut(true);

        // Placeholder behavior; connect your authentication logout API.
        setTimeout(() => {
            setIsLoggingOut(false);
            window.alert("Connect your logout handler to sign out.");
        }, 800);
    }

    return (
        <footer className="mt-8 flex w-full flex-col items-center px-5">
            {onLogout && (
                <button
                    type="button"
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 py-3 font-['Space_Grotesk'] text-sm font-semibold text-red-700 transition-colors hover:bg-red-600 hover:text-white disabled:opacity-60"
                >
                    <span
                        className={`material-symbols-outlined text-[18px] ${isLoggingOut ? "animate-spin" : ""
                            }`}
                    >
                        {isLoggingOut ? "refresh" : "logout"}
                    </span>

                    {isLoggingOut ? "Signing Out..." : "Log Out Session"}
                </button>
            )}

            <BuiltByZinth className="mt-6 w-full" />

            <div className="mt-4 flex flex-col items-center gap-1 text-center">
                <div className="flex flex-wrap items-center justify-center gap-2 font-['Space_Grotesk'] text-[11px] font-semibold uppercase tracking-widest text-slate-600">
                    <span>Zinth Labs Pvt Ltd</span>
                    <span className="h-1 w-1 rounded-full bg-slate-400" />
                    <span>Arena Operating System</span>
                </div>

                <span className="font-['Space_Grotesk'] text-[11px] text-slate-500">
                    Build v2.4.1 (Clean Sheet Release)
                </span>
            </div>
        </footer>
    );
}
