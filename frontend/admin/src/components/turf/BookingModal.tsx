import { useEffect, useState } from "react";
import { AlertTriangle, CalendarDays, Clock, LandPlot, Loader2, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useStore } from "@/lib/store";
import { fmtDate, inr } from "@/lib/turf-data";
import { selectCls } from "./ui-bits";
import { adminFetch } from "@/lib/api";
import { useSubscription } from "@/lib/useSubscription";
import { METHOD_LABELS, MANUAL_METHODS } from "@/lib/business";
import { usePitches } from "@/lib/usePitches";
import { consecutiveSlots, durationLabel, slotMinutes } from "@/lib/booking-duration";

interface ApiSlotItem {
  _id: string;
  id: string;
  start_time: string;
  end_time: string;
  category: string;
  price: number;
  is_booked: boolean;
}

interface AvailabilityResponse {
  date: string;
  slots: ApiSlotItem[];
}

const to12 = (t?: string) => {
  if (!t) return "";
  const [hStr, mStr = "00"] = t.split(":");
  const h = Number(hStr);
  const s = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr} ${s}`;
};

export function BookingModal() {
  const { draft, closeBooking } = useStore();
  const queryClient = useQueryClient();
  const { isInactive, status, manualBookingLocked, bookingsDisabled } = useSubscription();
  const open = !!draft;

  const [date, setDate] = useState("");
  const [slotId, setSlotId] = useState("");
  const [slotCount, setSlotCount] = useState(1);
  const [pitchId, setPitchId] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; phone?: string; slot?: string; pitch?: string; advance?: string }>({});
  const [conflict, setConflict] = useState<string | null>(null);
  const [prefilled, setPrefilled] = useState(false);
  // Money taken at the counter right now
  const [payNow, setPayNow] = useState<"full" | "partial" | "none">("full");
  const [partialAmount, setPartialAmount] = useState("");
  const [method, setMethod] = useState("cash");

  // Sync draft state when opened
  useEffect(() => {
    if (draft) {
      setDate(draft.date ?? fmtDate(new Date()));
      setSlotId(draft.slotId ?? "");
      setSlotCount(1);
      setPitchId(draft.pitchId ?? "");
      setPrefilled(!!draft.slotId && !!draft.pitchId);
      setName("");
      setPhone("");
      setErrors({});
      setConflict(null);
      setPayNow("full");
      setPartialAmount("");
      setMethod("cash");
    }
  }, [draft]);

  const { pitches, isLoading: pitchesLoading } = usePitches();
  const pitch = pitches.find((p) => p._id === pitchId);

  // Default to the first pitch when none was preselected
  useEffect(() => {
    const first = pitches[0];
    if (open && !pitchId && first) setPitchId(first._id);
  }, [open, pitchId, pitches]);

  // Fetch availability for the selected date ON the selected pitch
  // (a slot is unique per pitch per day, regardless of sport)
  const { data: availabilityData, isLoading: slotsLoading } = useQuery({
    queryKey: ["admin-time-slots-availability", date, pitchId],
    queryFn: () =>
      adminFetch<AvailabilityResponse>(
        `/admin/time-slots/availability?date=${date}&pitch=${pitchId}`
      ),
    enabled: open && !!date && !!pitchId,
  });

  const slots = availabilityData?.slots ?? [];
  const slot = slots.find((s) => s._id === slotId || s.id === slotId);
  const availableSlots = slots.filter((s) => !s.is_booked);
  const consecutive = consecutiveSlots(slots, slot);
  const selected = consecutive.slice(0, slotCount);
  const validRange = selected.length === slotCount;
  const duration = selected.reduce((sum, s) => sum + slotMinutes(s), 0);
  const total = Math.round(selected.reduce((sum, s) => sum + s.price, 0) * 100) / 100;
  const timeRange = validRange ? `${to12(slot?.start_time)} – ${to12(selected.at(-1)?.end_time)}` : "";

  function changeStart(id: string) {
    setSlotId(id);
    setSlotCount(1);
    setConflict(null);
    setErrors({});
  }

  const dateLabel = date
    ? new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isInactive) {
      toast.error(`Account is ${status.toUpperCase()}. Write access is blocked until subscription is renewed.`);
      return;
    }
    if (manualBookingLocked) {
      toast.error(
        bookingsDisabled
          ? "Bookings are currently disabled for this venue."
          : "Manual bookings are not included in your plan. Upgrade to unlock them.",
      );
      return;
    }
    const errs: typeof errors = {};
    if (name.trim().length < 2) errs.name = "Enter the customer's name";
    const cleanPhone = phone.replace(/\D/g, "").slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      errs.phone = "Enter a valid 10-digit mobile number";
    }
    if (!pitchId) errs.pitch = "Choose a pitch";
    if (!slotId) errs.slot = "Choose a time slot";
    else if (!validRange) errs.slot = "Choose an available time range of up to 6 hours.";
    const partialPaid = Number(partialAmount);
    if (payNow === "partial" && (!Number.isFinite(partialPaid) || partialPaid < 1 || partialPaid >= total)) {
      errs.advance = "Enter an advance of at least ₹1 and less than the booking price.";
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    setConflict(null);

    try {
      // Slot is booked on the chosen pitch; service defaults server-side
      const res = await adminFetch<{
        message: string;
        booking: { _id: string; booking_ref: string };
      }>("/admin/bookings", {
        method: "POST",
        body: JSON.stringify({
          customer_name: name.trim(),
          customer_phone: cleanPhone,
          pitch: pitchId,
          date,
          time_slots: selected.map((s) => s._id),
          status: payNow === "full" ? "paid" : payNow === "partial" ? "partial" : "pending",
          payment_type: payNow === "partial" ? "partial" : "full",
          amount_paid: payNow === "full" ? total : payNow === "partial" ? partialPaid : 0,
          payment_method: method,
        }),
      });

      toast.success(`Booking ${res.booking.booking_ref} confirmed`, {
        description: `${name.trim()} · ${pitch?.name ?? "Pitch"} · ${timeRange} on ${dateLabel}`,
      });

      // Invalidate query caches so Calendar & Bookings refresh immediately
      queryClient.invalidateQueries({ queryKey: ["admin-time-slots-availability"] });
      queryClient.invalidateQueries({ queryKey: ["admin-month-availability"] });
      queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["admin-payments"] });
      queryClient.invalidateQueries({ queryKey: ["admin-daily-report"] });

      closeBooking();
    } catch (err: any) {
      setConflict(err.message || "Failed to create booking");
      setPrefilled(false);
      setSlotId("");
      setSlotCount(1);
      queryClient.invalidateQueries({ queryKey: ["admin-time-slots-availability", date, pitchId] });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && closeBooking()}>
      <DialogContent className="max-h-[92dvh] gap-0 overflow-y-auto p-0 sm:max-w-[440px]">
        <DialogHeader className="border-b px-5 py-4">
          <DialogTitle className="text-[16px]">Book Time Slot</DialogTitle>
          <DialogDescription className="text-[12.5px]">
            Manual booking · customer pays at venue
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4 px-5 py-4">
          {conflict && (
            <div className="flex items-start gap-2 rounded-md border border-destructive/25 bg-danger-soft px-3 py-2 text-[12.5px] text-destructive">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {conflict}
            </div>
          )}

          {prefilled && slot ? (
            <div className="rounded-md border border-primary/20 bg-primary-soft p-3">
              <div className="grid grid-cols-2 gap-y-2 text-[13px]">
                <Row icon={CalendarDays} text={dateLabel} />
                <Row icon={Clock} text={timeRange || "Unavailable"} />
                <span className="col-span-2">
                  <Row icon={LandPlot} text={pitch ? `${pitch.name} · ${pitch.size}` : "—"} />
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPrefilled(false)}
                className="mt-2 text-[12px] font-medium text-primary hover:underline"
              >
                Change slot
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-[12.5px]">Pitch</Label>
                <select
                  value={pitchId}
                  onChange={(e) => {
                    setPitchId(e.target.value);
                    changeStart("");
                  }}
                  className={selectCls + " h-9 w-full"}
                  aria-invalid={!!errors.pitch}
                  disabled={pitchesLoading}
                >
                  {pitchesLoading ? (
                    <option value="">Loading pitches…</option>
                  ) : pitches.length === 0 ? (
                    <option value="">No pitches configured — add one under Pitches</option>
                  ) : (
                    pitches.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name} · {p.size}
                      </option>
                    ))
                  )}
                </select>
                {errors.pitch && <p className="text-[12px] text-destructive">{errors.pitch}</p>}
              </div>
              <div className="space-y-1.5">
                <Label className="text-[12.5px]">Date</Label>
                <Input
                  type="date"
                  min={fmtDate(new Date())}
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    changeStart("");
                  }}
                  className="h-9"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bk-start" className="text-[12.5px]">Starting slot</Label>
                <select
                  id="bk-start"
                  value={slotId}
                  onChange={(e) => changeStart(e.target.value)}
                  className={selectCls + " h-9 w-full"}
                  aria-invalid={!!errors.slot}
                  disabled={slotsLoading}
                >
                  <option value="">
                    {slotsLoading
                      ? "Loading open slots…"
                      : availableSlots.length
                      ? `Select from ${availableSlots.length} open slots`
                      : "No slots open on this date"}
                  </option>
                  {availableSlots.map((s) => (
                    <option key={s._id} value={s._id}>
                      {to12(s.start_time)} – {to12(s.end_time)} · {inr(s.price)} ({s.category})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[13px] font-medium">Duration</p>
                <p className="text-xs text-muted-foreground">{!prefilled && timeRange ? timeRange : "Up to 6 hours"}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="icon" aria-label="Decrease duration"
                  disabled={submitting || slotCount <= 1} onClick={() => setSlotCount(slotCount - 1)}>
                  <Minus />
                </Button>
                <output className="min-w-16 text-center text-sm font-semibold">
                  {validRange ? durationLabel(duration) : "—"}
                </output>
                <Button type="button" variant="outline" size="icon" aria-label="Increase duration"
                  disabled={submitting || slotCount >= consecutive.length} onClick={() => setSlotCount(slotCount + 1)}>
                  <Plus />
                </Button>
              </div>
            </div>
            {slotId && !slotsLoading && !validRange ? (
              <p className="text-xs text-destructive">This time range is unavailable. Choose a shorter duration or another start.</p>
            ) : errors.slot && <p className="text-xs text-destructive">{errors.slot}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="bk-name" className="text-[12.5px]">
              Customer name
            </Label>
            <Input
              id="bk-name"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rahul Sharma"
              className="h-9"
              aria-invalid={!!errors.name}
            />
            {errors.name && <p className="text-[12px] text-destructive">{errors.name}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="bk-phone" className="text-[12.5px]">
              Phone number
            </Label>
            <div className="flex">
              <span className="grid place-items-center rounded-l-md border border-r-0 bg-surface px-2.5 text-[13px] text-muted-foreground">
                +91
              </span>
              <Input
                id="bk-phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                placeholder="98765 43210"
                className="h-9 rounded-l-none"
                aria-invalid={!!errors.phone}
              />
            </div>
            {errors.phone && <p className="text-[12px] text-destructive">{errors.phone}</p>}
          </div>

          <div className="flex items-center justify-between rounded-md bg-surface px-3 py-2.5">
            <span className="text-[13px] text-muted-foreground">Booking price</span>
            <span className="text-[17px] font-semibold">{validRange ? inr(total) : "—"}</span>
          </div>

          <div className="space-y-2">
            <Label className="text-[12.5px]">Payment now</Label>
            <div className="grid grid-cols-3 gap-1.5 rounded-md border p-1 text-[12.5px]">
              {(
                [
                  ["full", "Paid in full"],
                  ["partial", "Advance"],
                  ["none", "Not paid yet"],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setPayNow(k)}
                  className={`rounded px-2 py-1.5 font-medium ${payNow === k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary"}`}
                >
                  {label}
                </button>
              ))}
            </div>
            {payNow !== "none" && (
              <div className="grid grid-cols-2 gap-2">
                {payNow === "partial" && (
                  <Input
                    type="number"
                    min={1}
                    value={partialAmount}
                    onChange={(e) => setPartialAmount(e.target.value)}
                    placeholder="Advance ₹"
                    className="h-9"
                  />
                )}
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                  className={selectCls + " h-9 w-full" + (payNow === "full" ? " col-span-2" : "")}
                  aria-label="Payment method"
                >
                  {MANUAL_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {METHOD_LABELS[m]}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {payNow === "partial" && errors.advance && <p className="text-xs text-destructive">{errors.advance}</p>}
            {payNow === "none" && (
              <p className="text-[11.5px] text-muted-foreground">
                Collect later from the booking.
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={closeBooking} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || manualBookingLocked || !validRange}>
              {submitting ? (
                <>
                  <Loader2 className="mr-1.5 size-4 animate-spin" />
                  Booking…
                </>
              ) : isInactive ? (
                "Locked (Account Inactive)"
              ) : manualBookingLocked ? (
                bookingsDisabled ? "Bookings Disabled" : "Locked (Upgrade Plan)"
              ) : (
                "Confirm Booking"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Row({ icon: I, text }: { icon: typeof Clock; text: string }) {
  return (
    <span className="flex items-center gap-1.5 font-medium">
      <I className="size-3.5 text-primary" /> {text}
    </span>
  );
}
