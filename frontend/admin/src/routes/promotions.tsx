import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  CalendarClock,
  Copy,
  ImagePlus,
  Loader2,
  Megaphone,
  Pencil,
  Plus,
  Sparkles,
  Tag,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader, Panel, StatusBadge } from "@/components/turf/ui-bits";
import { pageMeta } from "@/lib/meta";
import { adminFetch } from "@/lib/api";
import { useSubscription } from "@/lib/useSubscription";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/promotions")({
  head: () =>
    pageMeta("Promotions", "Show offers, announcements and events on the customer app home screen."),
  component: PromotionsPage,
});

type PromoType = "offer" | "announcement" | "event";
type PromoTheme = "emerald" | "amber" | "sky" | "rose" | "violet";

interface ApiPromotion {
  _id: string;
  type: PromoType;
  title: string;
  description: string;
  badge: string;
  coupon_code: string;
  cta_label: string;
  cta_link: string;
  image?: string;
  has_image?: boolean;
  theme: PromoTheme;
  active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  priority: number;
  createdAt?: string;
}

interface PromoForm {
  type: PromoType;
  title: string;
  description: string;
  badge: string;
  couponCode: string;
  ctaLabel: string;
  ctaLink: string;
  image: string;
  theme: PromoTheme;
  active: boolean;
  startsAt: string;
  endsAt: string;
  priority: string;
}

const TYPES: { value: PromoType; label: string; icon: typeof Tag; hint: string }[] = [
  { value: "offer", label: "Offer", icon: Tag, hint: "Discounts & coupon codes" },
  { value: "announcement", label: "Announcement", icon: Megaphone, hint: "News, timings, closures" },
  { value: "event", label: "Event", icon: Trophy, hint: "Tournaments, leagues" },
];

/** Same palette as the customer app banner. */
const THEMES: Record<PromoTheme, { swatch: string; from: string; accent: string; ring: string }> = {
  emerald: { swatch: "#34d399", from: "#064e3b", accent: "#34d399", ring: "rgba(52,211,153,.35)" },
  amber: { swatch: "#fbbf24", from: "#78350f", accent: "#fbbf24", ring: "rgba(251,191,36,.35)" },
  sky: { swatch: "#38bdf8", from: "#0c4a6e", accent: "#38bdf8", ring: "rgba(56,189,248,.35)" },
  rose: { swatch: "#fb7185", from: "#881337", accent: "#fb7185", ring: "rgba(251,113,133,.35)" },
  violet: { swatch: "#a78bfa", from: "#4c1d95", accent: "#a78bfa", ring: "rgba(167,139,250,.35)" },
};

const LINK_PRESETS = [
  { value: "/book", label: "Book a slot" },
  { value: "/bookings", label: "My bookings" },
  { value: "", label: "No button" },
];

const emptyForm: PromoForm = {
  type: "offer",
  title: "",
  description: "",
  badge: "",
  couponCode: "",
  ctaLabel: "Book now",
  ctaLink: "/book",
  image: "",
  theme: "emerald",
  active: true,
  startsAt: "",
  endsAt: "",
  priority: "0",
};

/** yyyy-mm-dd in local time, for <input type="date">. */
const toDateInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

function promoStatus(p: ApiPromotion): "Live" | "Scheduled" | "Expired" | "Hidden" {
  if (!p.active) return "Hidden";
  const now = Date.now();
  if (p.ends_at && new Date(p.ends_at).getTime() < now) return "Expired";
  if (p.starts_at && new Date(p.starts_at).getTime() > now) return "Scheduled";
  return "Live";
}

/** Downscale + re-encode an uploaded image so banners stay small (< ~400 KB). */
async function compressImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read that image."));
      el.src = url;
    });
    const maxW = 1200;
    const scale = Math.min(1, maxW / img.naturalWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    let quality = 0.82;
    let out = canvas.toDataURL("image/jpeg", quality);
    while (out.length > 550_000 && quality > 0.4) {
      quality -= 0.12;
      out = canvas.toDataURL("image/jpeg", quality);
    }
    return out;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function PromotionsPage() {
  const queryClient = useQueryClient();
  const { isInactive, hasFeature } = useSubscription();
  const [isClient, setIsClient] = useState(false);
  useEffect(() => setIsClient(true), []);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ApiPromotion | null>(null);
  const [deleting, setDeleting] = useState<ApiPromotion | null>(null);
  const [form, setForm] = useState<PromoForm>(emptyForm);
  const [imageChanged, setImageChanged] = useState(false);
  const [loadingImage, setLoadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["admin-promotions"],
    queryFn: () => adminFetch<{ promotions: ApiPromotion[]; total: number }>("/admin/promotions"),
    enabled: isClient,
  });
  const list = data?.promotions ?? [];
  const liveCount = list.filter((p) => promoStatus(p) === "Live").length;

  // Offer the venue's active coupons as suggestions for the coupon field.
  const couponsOn = hasFeature("coupons");
  const { data: couponData } = useQuery({
    queryKey: ["admin-coupons"],
    queryFn: () => adminFetch<{ coupons: { code: string; active: boolean; discount_percentage: number }[] }>(
      "/admin/coupons",
    ),
    enabled: isClient && couponsOn,
    retry: false,
  });
  const couponOptions = (couponData?.coupons ?? []).filter((c) => c.active);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setImageChanged(false);
    setDialogOpen(true);
  };

  const openEdit = async (p: ApiPromotion) => {
    setEditing(p);
    setImageChanged(false);
    setForm({
      type: p.type,
      title: p.title,
      description: p.description,
      badge: p.badge,
      couponCode: p.coupon_code,
      ctaLabel: p.cta_label,
      ctaLink: p.cta_link,
      image: "",
      theme: p.theme,
      active: p.active,
      startsAt: toDateInput(p.starts_at),
      endsAt: toDateInput(p.ends_at),
      priority: String(p.priority ?? 0),
    });
    setDialogOpen(true);
    if (p.has_image) {
      setLoadingImage(true);
      try {
        const res = await adminFetch<{ promotion: ApiPromotion }>(`/admin/promotions/${p._id}`);
        setForm((f) => ({ ...f, image: res.promotion.image ?? "" }));
      } catch {
        toast.error("Couldn't load the banner image");
      } finally {
        setLoadingImage(false);
      }
    }
  };

  const save = async () => {
    if (!form.title.trim()) {
      toast.error("Give the promotion a title");
      return;
    }
    if (form.startsAt && form.endsAt && form.endsAt < form.startsAt) {
      toast.error("End date must be on or after the start date");
      return;
    }
    const payload: Record<string, unknown> = {
      type: form.type,
      title: form.title.trim(),
      description: form.description.trim(),
      badge: form.badge.trim(),
      coupon_code: form.couponCode.trim().toUpperCase(),
      cta_label: form.ctaLink ? form.ctaLabel.trim() || "Learn more" : "",
      cta_link: form.ctaLink.trim(),
      theme: form.theme,
      active: form.active,
      starts_at: form.startsAt ? new Date(`${form.startsAt}T00:00:00`).toISOString() : null,
      ends_at: form.endsAt ? new Date(`${form.endsAt}T23:59:59`).toISOString() : null,
      priority: Number(form.priority) || 0,
    };
    if (!editing || imageChanged) payload["image"] = form.image;

    setSubmitting(true);
    try {
      if (editing) {
        await adminFetch(`/admin/promotions/${editing._id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        toast.success("Promotion updated");
      } else {
        await adminFetch("/admin/promotions", { method: "POST", body: JSON.stringify(payload) });
        toast.success(form.active ? "Promotion is live on the customer app" : "Promotion saved (hidden)");
      }
      queryClient.invalidateQueries({ queryKey: ["admin-promotions"] });
      setDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to save promotion");
    } finally {
      setSubmitting(false);
    }
  };

  const toggle = async (p: ApiPromotion) => {
    setBusyId(p._id);
    try {
      const res = await adminFetch<{ message: string }>(`/admin/promotions/${p._id}/toggle`, {
        method: "PATCH",
      });
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["admin-promotions"] });
    } catch (err: any) {
      toast.error(err.message || "Failed to update");
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusyId(deleting._id);
    try {
      await adminFetch(`/admin/promotions/${deleting._id}`, { method: "DELETE" });
      toast.success(`"${deleting.title}" deleted`);
      queryClient.invalidateQueries({ queryKey: ["admin-promotions"] });
      setDeleting(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete");
    } finally {
      setBusyId(null);
    }
  };

  const fileRef = useRef<HTMLInputElement>(null);
  const onPickImage = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("Image is too large (max 8 MB before compression)");
      return;
    }
    try {
      const dataUrl = await compressImage(file);
      setForm((f) => ({ ...f, image: dataUrl }));
      setImageChanged(true);
    } catch (e: any) {
      toast.error(e.message || "Could not use that image");
    }
  };

  const linkPreset = LINK_PRESETS.some((l) => l.value === form.ctaLink) ? form.ctaLink : "custom";

  return (
    <div>
      <PageHeader
        title="Promotions"
        desc={
          isLoading
            ? "Loading promotions…"
            : `${liveCount} live on the customer app · ${list.length} total`
        }
        actions={
          <Button size="sm" onClick={openCreate} disabled={isInactive}>
            <Plus className="size-4" /> New promotion
          </Button>
        }
      />

      {isError && (
        <div className="mb-4 rounded-md border border-destructive/20 bg-danger-soft p-4 text-[13px] text-destructive">
          Failed to load promotions: {error instanceof Error ? error.message : "Unknown error"}
        </div>
      )}

      {isLoading && list.length === 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-56 animate-pulse rounded-lg border bg-muted/50" />
          ))}
        </div>
      ) : list.length === 0 && !isError ? (
        <Panel className="p-10 text-center">
          <div className="mx-auto mb-3 grid size-11 place-items-center rounded-full bg-primary-soft text-primary">
            <Megaphone className="size-5" />
          </div>
          <p className="text-[14px] font-medium">No promotions yet</p>
          <p className="mx-auto mt-1 max-w-sm text-[12.5px] text-muted-foreground">
            Promotions appear as a swipeable banner on the customer app home screen — use them for
            coupon offers, tournament sign-ups, new timings or closures.
          </p>
          <Button size="sm" onClick={openCreate} className="mt-4" disabled={isInactive}>
            <Plus className="size-4" /> Create your first promotion
          </Button>
        </Panel>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((p) => {
            const status = promoStatus(p);
            return (
              <Panel key={p._id} className="flex flex-col overflow-hidden">
                <div className="p-3 pb-0">
                  <PromoPreview
                    promo={{
                      type: p.type,
                      title: p.title,
                      description: p.description,
                      badge: p.badge,
                      couponCode: p.coupon_code,
                      ctaLabel: p.cta_label,
                      ctaLink: p.cta_link,
                      theme: p.theme,
                      image: "",
                    }}
                    compact
                    hasImage={p.has_image}
                  />
                </div>
                <div className="flex flex-1 flex-col gap-2 p-3">
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      status={
                        status === "Live"
                          ? "Active"
                          : status === "Hidden"
                            ? "Inactive"
                            : status
                      }
                    />
                    <span className="text-[11.5px] capitalize text-muted-foreground">{p.type}</span>
                    <span className="ml-auto text-[11.5px] text-muted-foreground">
                      Order {p.priority}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
                    <CalendarClock className="size-3.5 shrink-0" />
                    {p.starts_at || p.ends_at ? (
                      <span>
                        {p.starts_at ? fmtDate(p.starts_at) : "Now"} →{" "}
                        {p.ends_at ? fmtDate(p.ends_at) : "No end date"}
                      </span>
                    ) : (
                      <span>Always on</span>
                    )}
                  </div>
                  <div className="mt-auto flex items-center gap-2 border-t pt-2.5">
                    <label className="flex cursor-pointer items-center gap-2 text-[12.5px]">
                      <Switch
                        checked={p.active}
                        disabled={isInactive || busyId === p._id}
                        onCheckedChange={() => toggle(p)}
                      />
                      {p.active ? "Showing" : "Hidden"}
                    </label>
                    <div className="ml-auto flex items-center gap-1">
                      <button
                        title="Edit"
                        disabled={isInactive}
                        onClick={() => openEdit(p)}
                        className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-40"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                      <button
                        title="Delete"
                        disabled={isInactive}
                        onClick={() => setDeleting(p)}
                        className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-danger-soft hover:text-destructive disabled:opacity-40"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </Panel>
            );
          })}
        </div>
      )}

      {/* Create / edit */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-[880px]">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit promotion" : "New promotion"}</DialogTitle>
          </DialogHeader>

          <div className="grid gap-5 md:grid-cols-[1fr_320px]">
            {/* Form */}
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                {TYPES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setForm({ ...form, type: t.value })}
                    className={cn(
                      "rounded-md border px-2.5 py-2 text-left transition-colors",
                      form.type === t.value
                        ? "border-primary bg-primary-soft"
                        : "hover:bg-secondary",
                    )}
                  >
                    <t.icon
                      className={cn(
                        "mb-1 size-4",
                        form.type === t.value ? "text-primary" : "text-muted-foreground",
                      )}
                    />
                    <div className="text-[12.5px] font-medium">{t.label}</div>
                    <div className="hidden text-[11px] text-muted-foreground sm:block">{t.hint}</div>
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                <Label>Title</Label>
                <Input
                  value={form.title}
                  maxLength={80}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder={
                    form.type === "offer"
                      ? "Flat 20% off weekday nights"
                      : form.type === "event"
                        ? "Midnight 5v5 League — registrations open"
                        : "New floodlights on Pitch B"
                  }
                  autoFocus
                />
              </div>

              <div className="space-y-1.5">
                <Label>Description</Label>
                <Textarea
                  value={form.description}
                  maxLength={240}
                  rows={2}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="One or two lines customers will read on the banner."
                />
                <p className="text-right text-[11px] text-muted-foreground">
                  {form.description.length}/240
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Badge</Label>
                  <Input
                    value={form.badge}
                    maxLength={24}
                    onChange={(e) => setForm({ ...form, badge: e.target.value })}
                    placeholder="LIMITED TIME"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Coupon code</Label>
                  <Input
                    value={form.couponCode}
                    list="promo-coupon-options"
                    maxLength={20}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        couponCode: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
                      })
                    }
                    placeholder="Optional"
                  />
                  <datalist id="promo-coupon-options">
                    {couponOptions.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.discount_percentage}% off
                      </option>
                    ))}
                  </datalist>
                </div>
              </div>
              {form.couponCode && couponsOn && couponData &&
                !couponOptions.some((c) => c.code === form.couponCode) && (
                  <p className="-mt-2 text-[11.5px] text-warning">
                    No active coupon named {form.couponCode} — create it under Coupons so customers
                    can redeem it.
                  </p>
                )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Button goes to</Label>
                  <select
                    value={linkPreset}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        ctaLink: e.target.value === "custom" ? "https://" : e.target.value,
                      })
                    }
                    className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-[13px]"
                  >
                    {LINK_PRESETS.map((l) => (
                      <option key={l.label} value={l.value}>
                        {l.label}
                      </option>
                    ))}
                    <option value="custom">Custom link…</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>Button text</Label>
                  <Input
                    value={form.ctaLabel}
                    maxLength={24}
                    disabled={!form.ctaLink}
                    onChange={(e) => setForm({ ...form, ctaLabel: e.target.value })}
                    placeholder="Book now"
                  />
                </div>
                {linkPreset === "custom" && (
                  <div className="col-span-2 space-y-1.5">
                    <Input
                      value={form.ctaLink}
                      onChange={(e) => setForm({ ...form, ctaLink: e.target.value })}
                      placeholder="https://instagram.com/yourturf"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Banner image (optional)</Label>
                <div className="flex items-center gap-2">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      onPickImage(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileRef.current?.click()}
                    disabled={loadingImage}
                  >
                    {loadingImage ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <ImagePlus className="size-4" />
                    )}
                    {form.image ? "Replace image" : "Upload image"}
                  </Button>
                  {form.image && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setForm({ ...form, image: "" });
                        setImageChanged(true);
                      }}
                    >
                      <X className="size-4" /> Remove
                    </Button>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  A wide photo of the turf works best. It's darkened behind the text automatically.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label>Colour</Label>
                <div className="flex gap-2">
                  {(Object.keys(THEMES) as PromoTheme[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      aria-label={t}
                      title={t}
                      onClick={() => setForm({ ...form, theme: t })}
                      className={cn(
                        "size-7 rounded-full border-2 transition-transform",
                        form.theme === t ? "scale-110 border-foreground" : "border-transparent",
                      )}
                      style={{ background: THEMES[t].swatch }}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label>Show from</Label>
                  <Input
                    type="date"
                    value={form.startsAt}
                    onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Until</Label>
                  <Input
                    type="date"
                    value={form.endsAt}
                    onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Order</Label>
                  <Input
                    type="number"
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                  />
                </div>
              </div>
              <p className="-mt-2 text-[11px] text-muted-foreground">
                Leave dates empty to show it until you turn it off. Lower order shows first.
              </p>

              <label className="flex cursor-pointer items-center justify-between rounded-md border px-3 py-2 text-[13px]">
                <span>Show on customer app</span>
                <Switch checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} />
              </label>
            </div>

            {/* Live preview */}
            <div className="md:sticky md:top-0 md:self-start">
              <div className="mb-2 flex items-center gap-1.5 text-[11.5px] font-medium uppercase tracking-wide text-muted-foreground">
                <Sparkles className="size-3.5" /> Customer app preview
              </div>
              <div className="rounded-xl bg-[#0b0d0e] p-3">
                <PromoPreview
                  promo={{
                    ...form,
                    ctaLabel: form.ctaLink ? form.ctaLabel || "Learn more" : "",
                  }}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button onClick={save} disabled={submitting || loadingImage}>
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Saving…
                </>
              ) : editing ? (
                "Save changes"
              ) : (
                "Publish promotion"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete promotion</AlertDialogTitle>
            <AlertDialogDescription>
              Delete <span className="font-semibold text-foreground">"{deleting?.title}"</span>? It
              will disappear from the customer app. Any linked coupon keeps working.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busyId === deleting?._id}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                confirmDelete();
              }}
              disabled={busyId === deleting?._id}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/** Mirrors the customer app's home-screen banner (always dark, like the app). */
function PromoPreview({
  promo,
  compact,
  hasImage,
}: {
  promo: Pick<
    PromoForm,
    "type" | "title" | "description" | "badge" | "couponCode" | "ctaLabel" | "ctaLink" | "theme" | "image"
  >;
  compact?: boolean;
  hasImage?: boolean | undefined;
}) {
  const t = THEMES[promo.theme] ?? THEMES.emerald;
  const Icon = promo.type === "event" ? Trophy : promo.type === "announcement" ? Megaphone : Tag;
  const badge = promo.badge || (promo.type === "offer" ? "Offer" : promo.type === "event" ? "Event" : "News");

  return (
    <div
      className="relative overflow-hidden rounded-2xl border text-white"
      style={{
        borderColor: t.ring,
        background: `linear-gradient(135deg, ${t.from} 0%, #111315 70%)`,
        minHeight: compact ? 132 : 168,
      }}
    >
      {promo.image && (
        <>
          <img src={promo.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/20" />
        </>
      )}
      {!promo.image && hasImage && (
        <span className="absolute right-2 top-2 rounded bg-black/50 px-1.5 py-0.5 text-[9.5px] text-white/70">
          has image
        </span>
      )}
      <div className="relative flex h-full flex-col gap-1.5 p-4">
        <span
          className="inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.15em]"
          style={{ background: `${t.accent}22`, color: t.accent }}
        >
          <Icon className="size-3" /> {badge}
        </span>
        <div className={cn("font-bold leading-tight", compact ? "text-[15px]" : "text-[18px]")}>
          {promo.title || "Your promotion title"}
        </div>
        {promo.description && (
          <p className={cn("text-white/70", compact ? "line-clamp-2 text-[11.5px]" : "text-[12px]")}>
            {promo.description}
          </p>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-1.5">
          {promo.couponCode && (
            <span
              className="inline-flex items-center gap-1.5 rounded-md border border-dashed px-2 py-1 font-mono text-[11px] font-bold tracking-wider"
              style={{ borderColor: t.accent, color: t.accent }}
            >
              {promo.couponCode} <Copy className="size-3 opacity-70" />
            </span>
          )}
          {promo.ctaLabel && (
            <span
              className="rounded-md px-3 py-1 text-[11px] font-bold uppercase tracking-wider"
              style={{ background: t.accent, color: "#0b0d0e" }}
            >
              {promo.ctaLabel}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
