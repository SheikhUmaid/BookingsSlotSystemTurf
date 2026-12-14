import { useEffect } from 'react';

export default function PriceBreakdownModal({
    isOpen,
    onClose,
    slotPrice = 1400,
    floodlightFee = 0,
    convenienceFee = 0,
}) {
    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') onClose?.();
        };

        window.addEventListener('keydown', handleKeyDown);
        document.body.style.overflow = 'hidden';

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = '';
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const total = slotPrice;

    const formatPrice = (amount) =>
        `₹${amount.toLocaleString('en-IN')}`;

    return (
        <div
            className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 transition-opacity duration-200"
            onClick={onClose}
            role="presentation"
        >
            <div
                className="w-full max-w-sm bg-white border border-slate-200 rounded-t-2xl sm:rounded-2xl p-5 shadow-2xl"
                role="dialog"
                aria-modal="true"
                aria-labelledby="price-modal-title"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3
                        id="price-modal-title"
                        className="font-headline-sm text-sm font-bold text-slate-900"
                    >
                        Rate Breakdown
                    </h3>

                    <button
                        type="button"
                        aria-label="Close price breakdown"
                        onClick={onClose}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                    >
                        <span className="material-symbols-outlined text-[18px]">
                            close
                        </span>
                    </button>
                </div>

                <div className="py-4 space-y-2.5 text-xs">
                    <div className="flex justify-between items-center text-slate-600">
                        <span>Base Slot Rate (60 mins)</span>
                        <span className="font-headline-sm font-semibold text-slate-900">
                            {formatPrice(slotPrice)}
                        </span>
                    </div>

                    <div className="flex justify-between items-center text-slate-600">
                        <span>Floodlights (Evening Session)</span>
                        <span className="font-headline-sm font-semibold text-slate-900">
                            {formatPrice(floodlightFee)}
                        </span>
                    </div>

                    <div className="flex justify-between items-center text-slate-600">
                        <span>Convenience Fee & GST (18%)</span>
                        <span className="font-headline-sm font-semibold text-slate-900">
                            {formatPrice(convenienceFee)}
                        </span>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex justify-between items-center">
                        <span className="font-bold text-slate-900 text-sm">
                            Total Payable
                        </span>
                        <span className="font-headline-sm font-bold text-base text-emerald-700">
                            {formatPrice(total)}
                        </span>
                    </div>
                </div>

                <div className="bg-slate-50 border border-slate-100 p-3 rounded-lg text-[11px] text-slate-600 flex items-center gap-2">
                    <span className="material-symbols-outlined text-[15px] text-emerald-600">
                        lock_clock
                    </span>
                    <span>Slot held for 10 minutes once you proceed.</span>
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    className="w-full mt-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-headline-sm text-xs font-bold transition-all"
                >
                    Close Breakdown
                </button>
            </div>
        </div>
    );
}