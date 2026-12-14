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
        <div className="relative rounded-xl border border-sky-200 bg-white p-4 pt-5 shadow-sm shadow-slate-900/5">
            <SnowCap variant="wide" />
            {/* Header row */}
            <div className="mb-3 flex items-start justify-between gap-3">
                <div className="flex items-start gap-2 min-w-0">
                    <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                            isAvailable ? "bg-emerald-500" : "bg-red-500"
                        }`}
                    />
                    <div className="min-w-0">
                        <p className="font-['Space_Grotesk'] text-[14px] font-semibold text-slate-900 leading-snug">
                            {pitch.name}
                            {pitch.size && (
                                <span className="ml-1.5 font-['Hanken_Grotesk'] text-[11px] font-normal text-slate-500">
                                    ({pitch.size})
                                </span>
                            )}
                        </p>
                        {pitch.description && (
                            <p className="font-['Hanken_Grotesk'] text-[11px] text-slate-500 leading-relaxed">
                                {pitch.description}
                            </p>
                        )}
                    </div>
                </div>

                {openCount !== null && (
                    <span
                        className={`shrink-0 rounded-md px-2 py-0.5 font-['Space_Grotesk'] text-[10px] font-bold uppercase tracking-wide ${
                            isAvailable
                                ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border border-red-200 bg-red-50 text-red-700"
                        }`}
                    >
                        {isAvailable ? `${openCount} Open` : "Full Today"}
                    </span>
                )}
            </div>

            {/* Next slot + action */}
            <div className="flex items-center justify-between gap-2">
                {nextSlot ? (
                    <div className="flex items-center gap-1.5 text-slate-500">
                        <Clock size={13} strokeWidth={1.8} />
                        <span className="font-['Hanken_Grotesk'] text-xs">
                            Next open:{" "}
                            <span className="font-semibold text-slate-900">{nextSlot}</span>
                        </span>
                    </div>
                ) : (
                    <div className="font-['Hanken_Grotesk'] text-xs text-slate-500">
                        {openCount === 0 ? "No slots left today" : "Check schedule"}
                    </div>
                )}

                <Link
                    to="/book"
                    className="flex items-center justify-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 font-['Space_Grotesk'] text-[10px] font-bold uppercase tracking-wide text-emerald-700 transition hover:bg-emerald-100"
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
                    <span className="font-['Space_Grotesk'] text-[11px] font-semibold uppercase tracking-widest text-slate-600">
                        Today&apos;s Pitch Availability
                    </span>
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                </div>
                <Link
                    to="/book"
                    className="font-['Space_Grotesk'] text-[11px] font-semibold uppercase tracking-wider text-emerald-700 hover:underline"
                >
                    View Slots
                </Link>
            </div>

            {loading ? (
                <div className="flex flex-col gap-3">
                    <div className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white" />
                </div>
            ) : list.length === 0 ? (
                <div className="relative flex items-center justify-between gap-3 rounded-xl border border-sky-200 bg-white p-4 pt-5 shadow-sm shadow-slate-900/5">
                    <SnowCap variant="wide" />
                    <div>
                        <p className="font-['Space_Grotesk'] text-[14px] font-semibold text-slate-900">
                            Check Today&apos;s Open Slots
                        </p>
                        <p className="font-['Hanken_Grotesk'] text-[11px] text-slate-500">
                            Pick your sport, pitch, and preferred time slot.
                        </p>
                    </div>
                    <Link
                        to="/book"
                        className="shrink-0 rounded-lg bg-emerald-50 px-3 py-1.5 font-['Space_Grotesk'] text-[10px] font-bold uppercase tracking-wide text-emerald-700 transition hover:bg-emerald-100"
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

