import mongoose from "mongoose";

/**
 * A banner the venue admin shows on the customer app's home screen:
 * a coupon offer, an announcement (e.g. "closed Sunday for re-turfing"),
 * or an event (tournament, league sign-ups).
 */
export const PROMOTION_TYPES = ["offer", "announcement", "event"];
export const PROMOTION_THEMES = ["emerald", "amber", "sky", "rose", "violet"];

const promotionSchema = new mongoose.Schema(
    {
        type: { type: String, enum: PROMOTION_TYPES, default: "offer" },
        title: { type: String, required: true, trim: true, maxlength: 80 },
        description: { type: String, trim: true, maxlength: 240, default: "" },
        // Small label on the banner, e.g. "LIMITED TIME", "NEW"
        badge: { type: String, trim: true, maxlength: 24, default: "" },
        // Optional coupon customers can copy / carry into checkout
        coupon_code: { type: String, trim: true, uppercase: true, maxlength: 20, default: "" },
        // Button: label + where it goes ("/book", "/bookings", or an https:// link)
        cta_label: { type: String, trim: true, maxlength: 24, default: "" },
        cta_link: { type: String, trim: true, maxlength: 500, default: "" },
        // Banner image: an https:// URL or a compressed data:image/... uploaded from the admin panel
        image: { type: String, default: "" },
        theme: { type: String, enum: PROMOTION_THEMES, default: "emerald" },
        active: { type: Boolean, default: true },
        // Optional schedule; null = no bound
        starts_at: { type: Date, default: null },
        ends_at: { type: Date, default: null },
        // Lower numbers show first
        priority: { type: Number, default: 0 },
    },
    { timestamps: true }
);

promotionSchema.index({ active: 1, priority: 1 });

const Promotion = mongoose.model("Promotion", promotionSchema);

export default Promotion;
