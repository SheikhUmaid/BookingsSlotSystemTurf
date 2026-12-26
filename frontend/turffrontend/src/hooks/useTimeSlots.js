
import { useEffect, useEffectEvent, useState } from "react";
import {
    fetchAllTimeSlots,
    fetchAvailableTimeSlots,
} from "../services/api.service";

const sessionConfig = {
    "Morning Sessions": {
        title: "Morning Sessions (06:00 – 12:00)",
        icon: "wb_twilight",
        iconColor: "text-primary",
    },
    "Afternoon Sessions": {
        title: "Afternoon Sessions (12:00 – 17:00)",
        icon: "light_mode",
        iconColor: "text-amber-400",
    },
    "Floodlit Evening": {
        title: "Floodlit Evening (17:00 – 23:00)",
        icon: "dark_mode",
        iconColor: "text-primary",
        prime: true,
    },
    "Late Night": {
        title: "Late Night (22:00 onwards)",
        icon: "nightlight",
        iconColor: "text-primary",
    },
};

const formatTime = (time) => {
    const [hours, minutes] = time.split(":").map(Number);
    const suffix = hours >= 12 ? "PM" : "AM";
    const displayHour = hours % 12 || 12;

    return `${String(displayHour).padStart(2, "0")}:${String(
        minutes
    ).padStart(2, "0")} ${suffix}`;
};

const formatTimeRange = (startTime, endTime) =>
    `${formatTime(startTime)} – ${formatTime(endTime)}`;


const normalizeTimeSlots = (allSlots, availableIds) => {
    const groupedSlots = new Map();

    for (const slot of allSlots) {
        const config = sessionConfig[slot.category];

        if (!config) continue;


        const normalizedSlot = {
            id: slot._id,
            time: formatTimeRange(slot.start_time, slot.end_time),
            price: slot.price,
            booked: !availableIds.has(String(slot._id)),
            ...(slot.category === "Late Night" && {
                lateNight: true,
                fullWidth: true,
            }),
        };

        if (!groupedSlots.has(slot.category)) {
            groupedSlots.set(slot.category, {
                ...config,
                slots: [],
            });
        }

        groupedSlots.get(slot.category).slots.push(normalizedSlot);
    }

    return Object.values(
        Object.fromEntries(groupedSlots)
    );
};

export const useTimeSlots = (date, pitch, { getHeldSlotIds, onAvailability }) => {
    const [timeSlots, setTimeSlots] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const updateSlots = useEffectEvent((allSlots, available) => {
        const openIds = new Set(available.map(slot => slot._id));
        // The public endpoint excludes the customer's own pending Razorpay hold.
        for (const id of getHeldSlotIds()) openIds.add(id);
        setTimeSlots(normalizeTimeSlots(allSlots, openIds));
        onAvailability(openIds);
    });

    useEffect(() => {
        // Availability is per pitch; nothing to fetch until one is chosen
        if (!date || !pitch) return;

        const controller = new AbortController();
        let allSlots;
        let refreshing = false;

        const loadTimeSlots = async () => {
            if (refreshing || document.hidden) return;
            refreshing = true;

            try {
                const [allResponse, availableResponse] =
                    await Promise.all([
                        allSlots ? null : fetchAllTimeSlots(),
                        fetchAvailableTimeSlots(date, pitch, {
                            signal: controller.signal,
                        }),
                    ]);

                if (controller.signal.aborted) return;

                if (allResponse) allSlots = allResponse.data;
                updateSlots(allSlots, availableResponse.data);
                setError(null);
            } catch (err) {
                if (controller.signal.aborted) return;
                if (!allSlots) setError(err);
                console.error("Error fetching time slots:", err);
            } finally {
                refreshing = false;
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        loadTimeSlots();
        const timer = window.setInterval(loadTimeSlots, 20000);
        document.addEventListener("visibilitychange", loadTimeSlots);
        window.addEventListener("focus", loadTimeSlots);
        return () => {
            controller.abort();
            window.clearInterval(timer);
            document.removeEventListener("visibilitychange", loadTimeSlots);
            window.removeEventListener("focus", loadTimeSlots);
        };
    }, [date, pitch]);

    return { timeSlots, loading, error };
};
