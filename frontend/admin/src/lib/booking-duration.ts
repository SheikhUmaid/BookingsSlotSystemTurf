type Slot = { start_time: string; end_time: string };

function minutes(time: string) {
  const [hour, minute] = time.split(":").map(Number);
  return Number(hour) * 60 + Number(minute);
}

export function slotMinutes(slot: Slot) {
  const end = slot.end_time === "00:00" ? 1440 : minutes(slot.end_time);
  return end - minutes(slot.start_time);
}

export function durationLabel(duration: number) {
  const hours = Math.floor(duration / 60);
  const mins = duration % 60;
  return [hours && `${hours} ${hours === 1 ? "hour" : "hours"}`, mins && `${mins} min`]
    .filter(Boolean).join(" ");
}

// Availability includes booked and maintenance slots, ordered by start time.
export function consecutiveSlots<T extends Slot & { is_booked: boolean }>(slots: T[], first: T | undefined) {
  const open: T[] = [];
  if (!first) return open;
  let duration = 0;
  let nextStart = first.start_time;
  for (const slot of slots.slice(slots.indexOf(first))) {
    const length = slotMinutes(slot);
    if (slot.is_booked || slot.start_time !== nextStart || !(length > 0) || duration + length > 360) break;
    open.push(slot);
    duration += length;
    nextStart = slot.end_time;
    if (nextStart === "00:00") break;
  }
  return open;
}
