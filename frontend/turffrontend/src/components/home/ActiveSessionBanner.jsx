import { useState } from "react";
import { QrCode } from "lucide-react";
import { useAuth } from "../../services/auth.service";
import { bookingTimes, dateFormatter } from "../../services/date.service";
import TicketQRModal from "../my_bookings/TicketQRModal";
import { SnowCap } from "./WinterOverlay";

export default function ActiveSessionBanner({ booking }) {
    const { isAuthenticated } = useAuth();
    const [showQR, setShowQR] = useState(false);

    if (!isAuthenticated || !booking) return null;

    const timeLabel = bookingTimes(booking.time_slots);
    const pitchLabel = booking.pitch?.name || booking.service?.name || "Turf";
    const dateLabel = dateFormatter(booking.date);

    return (
        <>
            <section className="mx-5 mb-4 pt-1">
                <div className="relative flex items-center justify-between gap-3 rounded-xl border border-sky-200/20 bg-surface-container px-4 pb-3 pt-4">
                    <SnowCap variant="wide" />
                    {/* Icon */}
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-400">
                        <span className="material-symbols-outlined text-[18px]">
                            calendar_today
                        </span>
                    </div>

                    {/* Session info */}
                    <div className="min-w-0 flex-1">
                        <p className="font-['Space_Grotesk'] text-[10px] font-semibold uppercase tracking-widest text-emerald-400">
                            Upcoming • {dateLabel}
                        </p>
                        <p className="truncate font-['Hanken_Grotesk'] text-sm font-medium text-white">
                            {timeLabel ? `${timeLabel} • ` : ""}{pitchLabel}
                        </p>
                        {booking.service?.name && booking.pitch?.name && (
                            <p className="truncate font-['Hanken_Grotesk'] text-[11px] text-on-surface-variant">
                                {booking.service.name}
                            </p>
                        )}
                    </div>

                    {/* QR shortcut */}
                    <button
                        type="button"
                        onClick={() => setShowQR(true)}
                        aria-label="Show QR pass"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.1] text-on-surface-variant transition hover:border-emerald-400/40 hover:text-emerald-400"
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

