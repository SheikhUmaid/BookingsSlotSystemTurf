import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { Link } from "react-router-dom";
import { usePitches } from "../../hooks/usePitches";
import { fetchAvailableTimeSlots } from "../../services/api.service";
import { SnowCap } from "./WinterOverlay";

function formatTime12h(time) {
    if (!time) return "";
    const [hours, minutes] = time.split(":").map(Number);
    const suffix = hours >= 12 ? "PM" : "AM";
    const displayHour = hours % 12 || 12;
    return `${String(displayHour).padStart(2, "0")}:${String(minutes || 0).padStart(2, "0")} ${suffix}`;
}

function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function PitchCard({ pitch, availability }) {
    const openCount = availability?.openCount ?? null;
    const nextSlot = availability?.nextSlot ?? null;
    const isAvailable = openCount === null ? true : openCount > 0;

    return (
        <div className="relative rounded-xl border border-sky-200/20 bg-surface-container p-4 pt-5">
            <SnowCap variant="wide" />
            {/* Header row */}
            <div className="mb-3 flex items-start justify-between gap-3">
                <div className="flex items-start gap-2 min-w-0">
                    <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                            isAvailable ? "bg-emerald-400" : "bg-red-400"
                        }`}
                    />
                    <div className="min-w-0">
                        <p className="font-['Space_Grotesk'] text-[14px] font-semibold text-white leading-snug">
                            {pitch.name}
                            {pitch.size && (
                                <span className="ml-1.5 font-['Hanken_Grotesk'] text-[11px] font-normal text-on-surface-variant">
                                    ({pitch.size})
                                </span>
                            )}
                        </p>
                        {pitch.description && (
                            <p className="font-['Hanken_Grotesk'] text-[11px] text-on-surface-variant leading-relaxed">
                                {pitch.description}
                            </p>
                        )}
                    </div>
                </div>

                {openCount !== null && (
                    <span
                        className={`shrink-0 rounded-md px-2 py-0.5 font-['Space_Grotesk'] text-[10px] font-bold uppercase tracking-wide ${
                            isAvailable
                                ? "border border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-400"
                                : "border border-red-400/20 bg-red-400/[0.08] text-red-300"
                        }`}
                    >
                        {isAvailable ? `${openCount} Open` : "Full Today"}
                    </span>
                )}
            </div>

            {/* Next slot + action */}
            <div className="flex items-center justify-between gap-2">
                {nextSlot ? (
                    <div className="flex items-center gap-1.5 text-on-surface-variant">
                        <Clock size={13} strokeWidth={1.8} />
                        <span className="font-['Hanken_Grotesk'] text-xs">
                            Next open:{" "}
                            <span className="font-semibold text-white">{nextSlot}</span>
                        </span>
                    </div>
                ) : (
                    <div className="font-['Hanken_Grotesk'] text-xs text-on-surface-variant">
                        {openCount === 0 ? "No slots left today" : "Check schedule"}
                    </div>
                )}

                <Link
                    to="/book"
                    className="flex items-center justify-center gap-1 rounded-lg bg-surface-container-high px-3 py-1.5 font-['Space_Grotesk'] text-[10px] font-bold uppercase tracking-wide text-emerald-400 transition hover:bg-surface-container-highest"
                >
                    Book Slot
                </Link>
            </div>
        </div>
    );
}

export default function LivePitchRadar() {
    const { pitches, loading } = usePitches();
    const [availabilityMap, setAvailabilityMap] = useState({});

    useEffect(() => {
        if (!Array.isArray(pitches) || pitches.length === 0) return;

        let cancelled = false;
        const todayISO = getTodayISO();

        Promise.all(
            pitches.map(async (pitch) => {
                try {
                    const res = await fetchAvailableTimeSlots(todayISO, pitch._id);
                    const slots = Array.isArray(res?.data) ? res.data : [];
                    const sorted = [...slots].sort((a, b) =>
                        String(a.start_time || "").localeCompare(String(b.start_time || ""))
                    );
                    const nextSlot = sorted[0]?.start_time
                        ? formatTime12h(sorted[0].start_time)
                        : null;
                    return [pitch._id, { openCount: slots.length, nextSlot }];
                } catch {
                    return [pitch._id, null];
                }
            })
        ).then((entries) => {
            if (cancelled) return;
            const nextMap = {};
            for (const [id, info] of entries) {
                if (info) nextMap[id] = info;
            }
            setAvailabilityMap(nextMap);
        });

        return () => {
            cancelled = true;
        };
    }, [pitches]);

    const list = Array.isArray(pitches) ? pitches : [];

    return (
        <section className="px-5 mb-6">
            {/* Section header */}
            <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <span className="font-['Space_Grotesk'] text-[11px] font-semibold uppercase tracking-widest text-[#bccac0]">
                        Today&apos;s Pitch Availability
                    </span>
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                </div>
                <Link
                    to="/book"
                    className="font-['Space_Grotesk'] text-[11px] font-semibold uppercase tracking-wider text-emerald-400 hover:underline"
                >
                    View Slots
                </Link>
            </div>

            {loading ? (
                <div className="flex flex-col gap-3">
                    <div className="h-24 animate-pulse rounded-xl border border-white/[0.06] bg-surface-container" />
                </div>
            ) : list.length === 0 ? (
                <div className="relative flex items-center justify-between gap-3 rounded-xl border border-sky-200/20 bg-surface-container p-4 pt-5">
                    <SnowCap variant="wide" />
                    <div>
                        <p className="font-['Space_Grotesk'] text-[14px] font-semibold text-white">
                            Check Today&apos;s Open Slots
                        </p>
                        <p className="font-['Hanken_Grotesk'] text-[11px] text-on-surface-variant">
                            Pick your sport, pitch, and preferred time slot.
                        </p>
                    </div>
                    <Link
                        to="/book"
                        className="shrink-0 rounded-lg bg-surface-container-high px-3 py-1.5 font-['Space_Grotesk'] text-[10px] font-bold uppercase tracking-wide text-emerald-400 transition hover:bg-surface-container-highest"
                    >
                        Book Slot
                    </Link>
                </div>
            ) : (
                <div className="flex flex-col gap-3">
                    {list.map((pitch) => (
                        <PitchCard
                            key={pitch._id}
                            pitch={pitch}
                            availability={availabilityMap[pitch._id]}
                        />
                    ))}
                </div>
            )}
        </section>
    );
}

