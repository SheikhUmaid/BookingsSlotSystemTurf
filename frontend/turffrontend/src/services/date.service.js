export function dateFormatter(isodate) {
    const date = new Date(isodate);

    const formattedDate = new Intl.DateTimeFormat('en-GB', {
        weekday: 'short', // "Fri"
        day: '2-digit',   // "06"
        month: 'short'    // "Oct"
    }).format(date);

    return formattedDate
}

// Merge adjoining slots, preserving gaps in bookings made online.
export function bookingTimes(slots = []) {
    const sorted = slots.filter(slot => slot?.start_time && slot?.end_time)
        .sort((a, b) => a.start_time.localeCompare(b.start_time));
    const ranges = [];
    for (const slot of sorted) {
        const previous = ranges.at(-1);
        if (previous?.end === slot.start_time) previous.end = slot.end_time;
        else ranges.push({ start: slot.start_time, end: slot.end_time });
    }
    return ranges.map(({ start, end }) => `${start} – ${end}`).join(", ");
}
