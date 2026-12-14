
import { useState } from "react";
import TicketQRModal from "./TicketQRModal";
import { dateFormatter } from "../../services/date.service";
import { useVenue } from "../../hooks/useVenue";

export default function UpcomingBooking({booking}) {
    const [showQR, setShowQR] = useState(false);
    const { venue, venueName } = useVenue();

    if (!booking) {
        return null;
    }


    const shareBooking = async () => {
        const message = `${booking.service?.name} confirmed at ${booking.pitch?.name ?? "the turf"}. ${dateFormatter(booking.date)}, ${booking.time_slots?.[0]?.start_time ?? ""}. Ref: ${booking._id}`;

        if (navigator.share) {
            try {
                await navigator.share({
                    title: `${venueName} Booking`,
                    text: message,
                    url: window.location.href,
                });
            } catch (error) {
                if (error.name !== "AbortError") {
                    console.error("Sharing failed:", error);
                }
            }
            return;
        }

        try {
            await navigator.clipboard.writeText(
                `${message}\n${window.location.href}`
            );
            alert("Booking details copied!");
        } catch {
            alert(message);
        }
    };

    const openDirections = () => {
        const url =
            venue?.directions_url ||
            `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                venue?.full_address || venueName
            )}`;

        window.open(url, "_blank", "noopener,noreferrer");
    };

    return (
        <>
            <section className="w-full min-w-0 px-4 pt-3 pb-2 flex flex-col gap-4">
                {/* Section heading */}
                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                        <span className="w-1.5 h-4 shrink-0 rounded-full bg-primary" />
                        <span className="text-xs uppercase tracking-wider text-on-surface-variant">
                            Immediate Match Session
                        </span>
                    </div>

                    <span className="flex items-center gap-1 text-xs uppercase tracking-wider text-primary shrink-0">
                        <span className="material-symbols-outlined text-sm">
                            sync
                        </span>
                        <span>Live Slot Active</span>
                    </span>
                </div>

                {/* Main booking card */}
                <article className="relative w-full min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-md shadow-slate-900/5">
                    {/* Turf image */}
                    <div
                        className="relative h-36 w-full bg-cover bg-center"
                        style={{
                            backgroundImage: `url("${'https://lh3.googleusercontent.com/aida-public/AB6AXuCd7-AZ52XPVXBpoSexcVVphhCQhIPv4i32Qm3Xu7bgh9eT_q_jC_gBlZiK_ov5m3cnfjoGQey1wj0IEKFKGTyxbXxJiCFkQuQ_5B4kVWUPPAqht86K6xgzadjNGJyPj6FgLHoGmkHS1WqcF-VikQUBt-wb68OnIZSIFZCOL6laZ_evfxufqjkBp51m_TgROLb22aotILp43wOS609xAiuYTDeEG6quYyUtlVqCoVV8TQiflydaR90LBw'}")`,
                        }}
                    >
                        <div className="absolute inset-0 bg-linear-to-t from-white via-slate-900/35 to-slate-900/20" />

                        {/* Status and sport */}
                        <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2 min-w-0">
                                <span className="inline-flex items-center gap-1.5 rounded-md bg-white/95 px-2.5 py-2 text-xs font-semibold uppercase tracking-wide text-emerald-700 shadow-xs">
                                    <span className="h-2 w-2 rounded-full bg-emerald-600" />
                                    {booking.status.toUpperCase()}
                                </span>

                                <span className="rounded-md bg-white/95 px-2.5 py-2 text-xs font-semibold uppercase tracking-wide text-slate-900 shadow-xs">
                                    {booking.service.name}
                                </span>
                            </div>

                            <span className="shrink-0 rounded-md bg-white/95 px-2.5 py-2 text-sm font-bold text-slate-900 shadow-xs">
                                ₹{booking.amount_paid.toLocaleString("en-IN")}
                            </span>
                        </div>
                    </div>

                    {/* Card content: consistent inner spacing */}
                    <div className="relative flex flex-col gap-4 p-4">
                        {/* Pitch and reference */}
                        <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                                <h2 className="text-lg font-medium leading-snug text-on-surface">
                                    {booking.service.description}
                                </h2>

                                <div className="mt-1 flex items-start gap-1.5 text-sm text-on-surface-variant">
                                    <span className="material-symbols-outlined text-base text-primary">
                                        stadium
                                    </span>
                                    <span>
                                        {booking.pitch
                                            ? `${booking.pitch.name} • ${booking.pitch.size}`
                                            : booking.service.description}
                                    </span>
                                </div>
                            </div>

                            <div className="shrink-0 text-right">
                                <span className="block text-[10px] uppercase tracking-wider text-on-surface-variant">
                                    Booking Ref
                                </span>
                                <span className="mt-1 block text-xs font-bold tracking-wider text-primary">
                                    {booking._id}
                                </span>
                            </div>
                        </div>

                        {/* Date and time */}
                        <div className="grid grid-cols-2 sm:grid-cols-2 gap-3 rounded-lg border border-slate-100 bg-slate-50 p-3">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white border border-slate-200 text-emerald-600">
                                    <span className="material-symbols-outlined text-xl">
                                        calendar_month
                                    </span>
                                </div>

                                <div className="min-w-0">
                                    <span className="block text-[10px] uppercase tracking-wider text-on-surface-variant">
                                        Match Date
                                    </span>
                                    <span className="mt-1 block text-sm font-medium leading-snug text-on-surface wrap-break-word">
                                        {dateFormatter(booking.date)}
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 min-w-0">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white border border-slate-200 text-emerald-600">
                                    <span className="material-symbols-outlined text-xl">
                                        schedule
                                    </span>
                                </div>

                                <div className="min-w-0">
                                    <span className="block text-[10px] uppercase tracking-wider text-on-surface-variant">
                                        Slot Timing
                                    </span>
                                    <span className="mt-1 block text-sm font-medium leading-snug text-on-surface">
                                        {booking.time_slots[0].start_time}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Primary action */}
                        <button
                            type="button"
                            onClick={() => setShowQR(true)}
                            className="flex w-full min-w-0 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 py-3 text-white shadow-sm transition-colors hover:bg-emerald-700 active:scale-[0.99]"
                        >
                            <span
                                className="material-symbols-outlined text-xl"
                                style={{ fontVariationSettings: "'FILL' 1" }}
                            >
                                qr_code_2
                            </span>
                            <span className="text-sm font-semibold uppercase tracking-wide">
                                View Ticket / QR Pass
                            </span>
                        </button>

                        {/* Secondary actions */}
                        <div className="grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={openDirections}
                                className="flex min-w-0 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2 py-3 text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
                            >
                                <span className="material-symbols-outlined text-lg text-emerald-600">
                                    near_me
                                </span>
                                <span className="text-xs font-medium uppercase tracking-wide">
                                    Directions
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={shareBooking}
                                className="flex min-w-0 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2 py-3 text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
                            >
                                <span className="material-symbols-outlined text-lg text-emerald-600">
                                    ios_share
                                </span>
                                <span className="text-xs font-medium uppercase tracking-wide">
                                    Share Squad
                                </span>
                            </button>
                        </div>
                    </div>
                </article>
            </section>

            {showQR && (
                <TicketQRModal
                    booking={booking}
                    onClose={() => setShowQR(false)}
                />
            )}
        </>
    );
}
