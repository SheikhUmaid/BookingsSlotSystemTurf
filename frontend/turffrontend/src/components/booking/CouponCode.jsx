
import { useState } from "react";

export default function CouponCode({
    onApply,
    onRemove,
    appliedCoupon = null,
    loading = false,
    initialCode = "",
}) {
    // Pre-filled when the customer arrives from a promotion banner (/book?coupon=CODE).
    const [code, setCode] = useState(initialCode);
    const [error, setError] = useState("");

    async function handleApply(e) {
        e.preventDefault();

        const couponCode = code.trim().toUpperCase();

        if (!couponCode) {
            setError("Enter a coupon code to continue.");
            return;
        }

        setError("");

        try {
            await onApply?.(couponCode);
        } catch (err) {
            // Server messages: "already used once per account", "expired", "not found"…
            setError(
                err?.response?.data?.message ||
                (err?.response ? "Invalid Coupon!" : err?.message) ||
                "Invalid Coupon!"
            );
        }
    }

    async function handleRemove() {
        setError("");
        setCode("");
        await onRemove?.();
    }

    return (
        <div className="p-4">
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
                <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-600">
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            className="h-5 w-5"
                            aria-hidden="true"
                        >
                            <path d="M3 8V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a3 3 0 0 0 0 6v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a3 3 0 0 0 0-6Z" />
                            <path d="M13 5v2m0 3v2m0 3v2" />
                        </svg>
                    </div>

                    <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold text-slate-900">
                            Have a coupon?
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                            Apply a code to save on your booking.
                        </p>
                    </div>
                </div>

                {appliedCoupon ? (
                    <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600/15 text-emerald-700">
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                className="h-5 w-5"
                                aria-hidden="true"
                            >
                                <path d="m5 12 4 4L19 6" />
                            </svg>
                        </div>

                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold tracking-wide text-emerald-700">
                                {appliedCoupon.code}
                            </p>
                            <p className="mt-1 text-xs text-slate-600">
                                Coupon applied successfully
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={handleRemove}
                            disabled={loading}
                            className="rounded-lg px-2 py-2 text-xs font-semibold text-slate-600 hover:bg-emerald-100 hover:text-slate-900 disabled:opacity-50"
                        >
                            Remove
                        </button>
                    </div>
                ) : (
                    <form onSubmit={handleApply}>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={code}
                                onChange={(e) => {
                                    setCode(e.target.value.toUpperCase());
                                    setError("");
                                }}
                                placeholder="Enter coupon code"
                                aria-label="Coupon code"
                                aria-invalid={Boolean(error)}
                                className="h-12 min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm font-semibold tracking-wider text-slate-900 outline-none placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/15 sm:px-4"
                            />

                            <button
                                type="submit"
                                disabled={loading || !code.trim()}
                                className="h-12 shrink-0 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white transition hover:bg-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                {loading ? "Applying..." : "Apply"}
                            </button>
                        </div>

                        {error && (
                            <p
                                role="alert"
                                className="mt-2 text-xs leading-5 text-red-600"
                            >
                                {error}
                            </p>
                        )}
                    </form>
                )}
            </section>
        </div>
    );
}
