
import { useMemo } from "react";

export default function CheckoutBar({
    slotPrice = 1400,
    fee = 0,
    depositPercent = 0,
    date = "",
    pitch = "",
    onDetailsClick,
    onProceed,
    isProcessing = false,
    couponLoading = false,
    disabled = false,
}) {
    const total = useMemo(() => slotPrice + fee, [slotPrice, fee]);

    const totalPaise = Math.round(total * 100);
    const deposit = Math.round(totalPaise * depositPercent / 100);
    const canSplit = !disabled && deposit >= 100 && deposit < totalPaise;

    const formatPrice = (price) =>
        `₹${price.toLocaleString("en-IN")}`;

    return (
        <div className="fixed bottom-[62px] left-0 right-0 z-40 bg-[#121416] border-t border-white/10 shadow-[0_-8px_24px_rgba(0,0,0,0.6)]">
            <div className="border-b border-white/10 px-4 py-2.5 max-w-xl mx-auto w-full">
                <div className="flex items-center justify-between gap-3">
                    <div className="flex flex-col min-w-0">
                        <div className="flex items-baseline gap-1.5">
                            <span className="font-headline-lg text-2xl font-black tracking-tight text-white leading-none">
                                {formatPrice(total)}
                            </span>

                            <button
                                type="button"
                                onClick={onDetailsClick}
                                className="text-[11px] text-on-surface-variant hover:text-white underline underline-offset-2 flex items-center gap-0.5"
                            >
                                <span>Details</span>
                                <span className="material-symbols-outlined text-[12px]">
                                    info
                                </span>
                            </button>
                        </div>

                        <p className="text-[11px] text-primary font-medium truncate mt-1">
                            {date} • {pitch}
                        </p>
                    </div>

                    {canSplit && (
                        <p className="text-right text-xs text-on-surface-variant">
                            With {depositPercent}% upfront<br />
                            <span className="font-semibold text-white">{formatPrice((totalPaise - deposit) / 100)} at venue</span>
                        </p>
                    )}
                </div>

                <div className="mt-2 flex gap-2 text-xs font-bold">
                    {canSplit && (
                        <button
                            type="button"
                            onClick={() => onProceed("partial")}
                            disabled={isProcessing || couponLoading}
                            className="flex-1 rounded-xl border border-primary/60 text-primary hover:bg-primary/10 min-h-11 px-2 transition disabled:opacity-60"
                        >
                            Pay {formatPrice(deposit / 100)} now
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => onProceed("full")}
                        disabled={isProcessing || couponLoading || disabled}
                        className="flex-1 rounded-xl bg-primary text-on-primary hover:bg-[#3ec470] min-h-11 px-2 transition disabled:opacity-60"
                    >
                        {disabled ? "Booking unavailable" : isProcessing ? "Opening checkout..." : canSplit ? "Pay in full" : "Proceed to payment"}
                    </button>
                </div>

                <div className="flex items-center justify-center gap-1.5 pt-1.5 mt-1.5 border-t border-white/5">
                    <span className="material-symbols-outlined text-[13px] text-primary">
                        verified_user
                    </span>
                    <span className="text-[11px] text-on-surface-variant font-medium">
                        Free cancellation up to 4 hrs before kick-off
                    </span>
                </div>
            </div>
        </div>
    );
}
