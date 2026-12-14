import { useState } from "react";
import { QrCode } from "lucide-react";
import { useAuth } from "../../services/auth.service";
import { dateFormatter } from "../../services/date.service";
import TicketQRModal from "../my_bookings/TicketQRModal";
import { SnowCap } from "./WinterOverlay";

function formatTime12h(time) {
    if (!time) return "";
    const [hours, minutes] = time.split(":").map(Number);
    const suffix = hours >= 12 ? "PM" : "AM";
    const displayHour = hours % 12 || 12;
    return `${String(displayHour).padStart(2, "0")}:${String(minutes || 0).padStart(2, "0")} ${suffix}`;
}

export default function ActiveSessionBanner({ booking }) {
    const { isAuthenticated } = useAuth();
    const [showQR, setShowQR] = useState(false);

    if (!isAuthenticated || !booking) return null;

    const firstSlot = booking.time_slots?.[0];
    const timeLabel = firstSlot?.start_time ? formatTime12h(firstSlot.start_time) : "";
    const pitchLabel = booking.pitch?.name || booking.service?.name || "Turf";
    const dateLabel = dateFormatter(booking.date);

    return (
        <>
            <section className="mx-5 mb-4 pt-1">
                <div className="relative flex items-center justify-between gap-3 rounded-xl border border-sky-200 bg-white px-4 pb-3 pt-4 shadow-sm shadow-slate-900/5">
                    <SnowCap variant="wide" />
                    {/* Icon */}
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                        <span className="material-symbols-outlined text-[18px]">
                            calendar_today
                        </span>
                    </div>

                    {/* Session info */}
                    <div className="min-w-0 flex-1">
                        <p className="font-['Space_Grotesk'] text-[10px] font-semibold uppercase tracking-widest text-emerald-700">
                            Upcoming • {dateLabel}
                        </p>
                        <p className="truncate font-['Hanken_Grotesk'] text-sm font-semibold text-slate-900">
                            {timeLabel ? `${timeLabel} • ` : ""}{pitchLabel}
                        </p>
                        {booking.service?.name && booking.pitch?.name && (
                            <p className="truncate font-['Hanken_Grotesk'] text-[11px] text-slate-500">
                                {booking.service.name}
                            </p>
                        )}
                    </div>

                    {/* QR shortcut */}
                    <button
                        type="button"
                        onClick={() => setShowQR(true)}
                        aria-label="Show QR pass"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                    >
                        <QrCode size={16} strokeWidth={1.8} />
                    </button>
                </div>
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

