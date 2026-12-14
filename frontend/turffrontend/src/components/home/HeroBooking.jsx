import { CalendarDays, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { useVenue } from "../../hooks/useVenue";
import { useAuth } from "../../services/auth.service";
import { SnowCap } from "./WinterOverlay";

const HERO_IMAGE =
    "https://lh3.googleusercontent.com/aida-public/AB6AXuBHvHM6uDbxB8C9Kf04H_BIDwfM7FrhrT_TuJzijzuqnwlvURBFrFF-utVQeidNAmsbUWvJy2Hc9ECmjG1sM8E1OFAed0vS0J6o-w7denrd4qdtlZWLB7Xt2zcDFCMgTKM--rDfv9tBvY0KDQegWLjR48hUiySvf9iiCUGLuvO1Ry8LDNtjR2Iv_HZKI393YxPg5AOIWu5eYSfD3DpJWJ9qmtfbEC8JeUJVr--fHtGRphhembrwfnvM7Q";

export default function HeroBooking() {
    const { venue, venueName } = useVenue();
    const { isAuthenticated } = useAuth();

    const statusLabel = venue?.opening_hours
        ? `Open ${venue.opening_hours}`
        : venue?.city
          ? `${venue.city} • Online Slot Booking`
          : "Floodlit Turf • Book Online";

    const directionsUrl =
        venue?.directions_url ||
        (venue?.full_address
            ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.full_address)}`
            : null);

    return (
        <section className="relative mx-5 mb-6 pt-1">
            <div className="relative">
                <SnowCap variant="wide" />
                <div className="overflow-hidden rounded-2xl border border-sky-200 bg-white shadow-md shadow-slate-900/10">
                    {/* Top status tag */}
                    <div className="flex items-center gap-2 border-b border-emerald-100 bg-emerald-50 px-4 pb-2 pt-3.5">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-600" />
                        <p className="truncate font-['Space_Grotesk'] text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-700">
                            {statusLabel}
                        </p>
                    </div>

                    {/* Hero panel with turf photo */}
                    <div
                        className="relative flex flex-col justify-end overflow-hidden"
                        style={{
                            backgroundImage: `url('${HERO_IMAGE}')`,
                            backgroundSize: "cover",
                            backgroundPosition: "center",
                            minHeight: "220px",
                        }}
                    >
                        {/* Gradient scrims over photo */}
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/15" />
                        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/65 via-transparent to-transparent" />

                        {/* Content */}
                        <div className="relative px-5 pb-5 pt-8">
                            <p className="mb-1 truncate font-['Space_Grotesk'] text-[10px] font-bold uppercase tracking-[0.25em] text-emerald-300">
                                {venueName}
                            </p>
                            <h2 className="mb-5 font-['Space_Grotesk'] text-[26px] font-bold leading-tight tracking-tight text-white">
                                {venue?.tagline ? (
                                    venue.tagline
                                ) : (
                                    <>
                                        Own The Pitch
                                        <br />
                                        Under The Lights
                                    </>
                                )}
                            </h2>

                            {/* CTA buttons */}
                            <div className="flex items-center gap-3">
                                <Link
                                    to="/book"
                                    className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 font-['Space_Grotesk'] text-xs font-bold uppercase tracking-wider text-white shadow-md shadow-emerald-950/30 transition hover:bg-emerald-400 active:scale-[0.98]"
                                >
                                    <span className="material-symbols-outlined text-[16px]">
                                        sports_soccer
                                    </span>
                                    Book a Slot Now
                                </Link>

                                {isAuthenticated ? (
                                    <Link
                                        to="/bookings"
                                        className="flex h-11 items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-4 font-['Space_Grotesk'] text-xs font-semibold uppercase tracking-wider text-white backdrop-blur-sm transition hover:bg-white/25"
                                    >
                                        <CalendarDays size={14} strokeWidth={2} />
                                        My Bookings
                                    </Link>
                                ) : directionsUrl ? (
                                    <a
                                        href={directionsUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="flex h-11 items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-4 font-['Space_Grotesk'] text-xs font-semibold uppercase tracking-wider text-white backdrop-blur-sm transition hover:bg-white/25"
                                    >
                                        <MapPin size={14} strokeWidth={2} />
                                        Directions
                                    </a>
                                ) : null}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

