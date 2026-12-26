import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { BookingModal } from "@/components/turf/BookingModal";
import { adminFetch } from "@/lib/api";
import { consecutiveSlots } from "@/lib/booking-duration";

vi.mock("@/lib/api", () => ({ adminFetch: vi.fn() }));
vi.mock("@/lib/useSubscription", () => ({ useSubscription: () => ({ manualBookingLocked: false }) }));
vi.mock("@/lib/usePitches", () => ({ usePitches: () => ({ pitches: [{ _id: "pitch", name: "Arena" }] }) }));
const draft = { date: "2030-01-02", pitchId: "pitch", slotId: "slot0" };
vi.mock("@/lib/store", () => ({ useStore: () => ({ draft, closeBooking: vi.fn() }) }));

function schedule(hours: number, count: number) {
  const time = (i: number) => `${String((i * hours + 10) % 24).padStart(2, "0")}:00`;
  return Array.from({ length: count }, (_, i) => ({
    _id: `slot${i}`, start_time: time(i), end_time: time(i + 1),
    is_booked: false, price: i < 2 ? 500 : 700,
  }));
}

it("uses elapsed time and stops before closures, gaps and midnight", () => {
  const slots = schedule(2, 8);
  expect(consecutiveSlots(slots, slots[0])).toHaveLength(3);
  expect(consecutiveSlots(slots, slots[5])).toHaveLength(2);
  expect(consecutiveSlots(slots.filter((_, i) => i !== 1), slots[0])).toHaveLength(1);
  slots[1]!.is_booked = true;
  expect(consecutiveSlots(slots, slots[0])).toHaveLength(1);
  expect(consecutiveSlots(slots, slots[1])).toHaveLength(0);
});

it("books all six hours at their individual rates and caps the stepper", async () => {
  const slots = schedule(1, 7);
  const api = vi.mocked(adminFetch).mockResolvedValueOnce({ slots })
    .mockResolvedValue({ booking: { booking_ref: "BK-1234" } });
  render(<QueryClientProvider client={new QueryClient()}><BookingModal /></QueryClientProvider>);
  await screen.findByText("1 hour");
  const more = screen.getByRole("button", { name: "Increase duration" });
  const less = screen.getByRole("button", { name: "Decrease duration" });
  expect(less).toBeDisabled();
  for (let i = 1; i < 6; i++) fireEvent.click(more);
  expect(more).toBeDisabled();
  expect(screen.getByText("10:00 AM – 4:00 PM")).toBeInTheDocument();
  fireEvent.click(less);
  expect(screen.getByText("5 hours")).toBeInTheDocument();
  fireEvent.click(more);
  fireEvent.change(screen.getByLabelText("Customer name"), { target: { value: "Test Player" } });
  fireEvent.change(screen.getByLabelText("Phone number"), { target: { value: "9000000000" } });
  fireEvent.click(screen.getByRole("button", { name: "Confirm Booking" }));
  await waitFor(() => expect(api).toHaveBeenCalledWith("/admin/bookings", expect.objectContaining({ method: "POST" })));
  expect(JSON.parse(String(api.mock.calls[1]?.[1]?.body))).toMatchObject({
    time_slots: slots.slice(0, 6).map(s => s._id), amount_paid: 3800, pitch: "pitch", date: draft.date,
  });
});
