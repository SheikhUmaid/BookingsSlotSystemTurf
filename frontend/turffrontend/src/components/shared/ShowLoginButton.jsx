import { useState } from "react";
import LoginModal from "./LoginModal";
import { useVenue } from "../../hooks/useVenue";

export default function ShowLoginButton({
    title = "Authentication",
    badge = "Sign In Required",
    heading,
    description = "Sign in with your mobile number to access this section, view your details, and manage reservations.",
    buttonText = "Log In / Sign Up",
    icon = "lock",
    variant = "card",
    className = "",
    onLoginSuccess,
    isOpen: controlledIsOpen,
    onClose: controlledOnClose,
}) {
    const { venueName } = useVenue();
    const [internalIsOpen, setInternalIsOpen] = useState(false);
    const isModalOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;

    const handleOpen = () => {
        if (controlledIsOpen === undefined) {
            setInternalIsOpen(true);
        }
    };

    const handleClose = () => {
        if (controlledOnClose) {
            controlledOnClose();
        } else {
            setInternalIsOpen(false);
        }
    };

    const handleSuccess = (userData) => {
        handleClose();
        onLoginSuccess?.(userData);
    };

    // Compact button-only variant
    if (variant === "button") {
        return (
            <>
                <button
                    type="button"
                    onClick={handleOpen}
                    className={`flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 font-['Space_Grotesk'] text-xs font-bold uppercase tracking-wider text-white transition-all hover:bg-emerald-700 active:scale-[0.99] shadow-md shadow-emerald-600/20 ${className}`}
                >
                    <span className="material-symbols-outlined text-[18px]">
                        {icon}
                    </span>
                    <span>{buttonText}</span>
                </button>

                <LoginModal
                    isOpen={isModalOpen}
                    onClose={handleClose}
                    onSuccess={handleSuccess}
                />
            </>
        );
    }

    // Default card variant matching the arena/turf theme
    return (
        <>
            <section className={`w-full ${className}`}>
                <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="font-['Space_Grotesk'] text-[11px] font-semibold uppercase tracking-widest text-slate-600">
                        {title}
                    </span>

                    {badge && (
                        <span className="font-['Space_Grotesk'] text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                            {badge}
                        </span>
                    )}
                </div>

                <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    {/* Header badge & icon */}
                    <div className="flex items-start justify-between gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-600">
                            <span className="material-symbols-outlined text-[24px]">
                                {icon}
                            </span>
                        </div>

                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-['Space_Grotesk'] text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                            {venueName}
                        </span>
                    </div>

                    {/* Headline & description */}
                    <h3 className="mt-4 font-['Space_Grotesk'] text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                        {heading || "Sign in to continue"}
                    </h3>

                    <p className="mt-2 font-['Hanken_Grotesk'] text-sm leading-relaxed text-slate-600">
                        {description}
                    </p>

                    {/* Feature bullet list */}
                    <div className="my-5 space-y-2.5 border-y border-slate-100 py-3.5">
                        <div className="flex items-center gap-2.5 text-xs text-slate-600">
                            <span className="material-symbols-outlined text-[17px] text-emerald-600">
                                verified_user
                            </span>
                            <span>Quick 6-digit OTP verification via mobile</span>
                        </div>

                        <div className="flex items-center gap-2.5 text-xs text-slate-600">
                            <span className="material-symbols-outlined text-[17px] text-emerald-600">
                                sports_soccer
                            </span>
                            <span>Access turf reservations, match slots &amp; QR passes</span>
                        </div>
                    </div>

                    {/* Action button */}
                    <button
                        type="button"
                        onClick={handleOpen}
                        className="flex h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 font-['Space_Grotesk'] text-sm font-bold uppercase tracking-wider text-white transition-all hover:bg-emerald-700 active:scale-[0.99] shadow-md shadow-emerald-600/20"
                    >
                        <span>{buttonText}</span>
                        <span className="material-symbols-outlined text-[18px]">
                            arrow_forward
                        </span>
                    </button>
                </div>
            </section>

            <LoginModal
                isOpen={isModalOpen}
                onClose={handleClose}
                onSuccess={handleSuccess}
            />
        </>
    );
}

// Named alias export
export { ShowLoginButton as LoginPrompt };

