
import { useMemo } from "react";

export default function CheckoutBar({
    slotPrice = 1400,
    fee = 49,
    date = "",
    pitch = "",
    onDetailsClick,
    onProceed,
    isProcessing = false,
    disabled = false,
}) {
    const total = useMemo(() => slotPrice + fee, [slotPrice, fee]);

    const formatPrice = (price) =>
        `₹${price.toLocaleString("en-IN")}`;

    return (
        <div className="fixed bottom-[62px] left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-6px_24px_rgba(15,23,42,0.08)]">
            <div className="border-b border-slate-100 px-4 py-2.5 max-w-xl mx-auto w-full">
                <div className="flex items-center justify-between gap-3">
                    <div className="flex flex-col min-w-0">
                        <div className="flex items-baseline gap-1.5">
                            <span className="font-headline-lg text-2xl font-black tracking-tight text-slate-900 leading-none">
                                {formatPrice(total)}
                            </span>

                            <button
                                type="button"
                                onClick={onDetailsClick}
                                className="text-[11px] text-slate-500 hover:text-slate-900 underline underline-offset-2 flex items-center gap-0.5"
                            >
                                <span>Details</span>
                                <span className="material-symbols-outlined text-[12px]">
                                    info
                                </span>
                            </button>
                        </div>

                        <p className="text-[11px] text-emerald-700 font-medium truncate mt-1">
                            {date} • {pitch}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onProceed}
                        disabled={isProcessing || disabled}
                        className="shrink-0 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-headline-sm text-xs font-bold tracking-wide flex items-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        <span>
                            {disabled ? "Booking Unavailable" : isProcessing ? "Securing Slot..." : "Proceed to Payment"}
                        </span>

                        <span className="material-symbols-outlined text-[16px]">
                            arrow_forward
                        </span>
                    </button>
                </div>

                <div className="flex items-center justify-center gap-1.5 pt-1.5 mt-1.5 border-t border-slate-100">
                    <span className="material-symbols-outlined text-[13px] text-emerald-600">
                        verified_user
                    </span>
                    <span className="text-[11px] text-slate-500 font-medium">
                        Free cancellation up to 4 hrs before kick-off
                    </span>
                </div>
            </div>
        </div>
    );
}
