import mongoose from "mongoose";
import Promotion, { PROMOTION_THEMES, PROMOTION_TYPES } from "../../models/promotion.model.js";

const MAX_IMAGE_CHARS = 1_500_000; // ~1.1 MB of base64; the admin panel compresses well below this
const DATA_IMAGE_RE = /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/;

/** In-app paths the customer app knows, or an absolute https link. */
function isValidLink(link) {
    if (!link) return true;
    if (/^\/[A-Za-z0-9/_\-?=&.%]*$/.test(link)) return true;
    try {
        const u = new URL(link);
        return u.protocol === "https:" || u.protocol === "http:";
    } catch {
        return false;
    }
}

function isValidImage(image) {
    if (!image) return true;
    if (image.length > MAX_IMAGE_CHARS) return false;
    if (image.startsWith("data:")) return DATA_IMAGE_RE.test(image);
    try {
        const u = new URL(image);
        return u.protocol === "https:" || u.protocol === "http:";
    } catch {
        return false;
    }
}

function parseOptionalDate(value) {
    if (value === undefined) return undefined;
    if (value === null || value === "") return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? "invalid" : d;
}

/**
 * Validate a create/update body. Returns { error } or { data } with only the
 * fields that were provided (so PATCH can send a subset).
 */
function readBody(body, { partial }) {
    const data = {};
    const str = (v) => (typeof v === "string" ? v.trim() : v == null ? "" : String(v).trim());

    if (body.title !== undefined || !partial) {
        const title = str(body.title);
        if (!title) return { error: "Title is required." };
        if (title.length > 80) return { error: "Title must be 80 characters or fewer." };
        data.title = title;
    }
    if (body.type !== undefined) {
        if (!PROMOTION_TYPES.includes(body.type)) return { error: "Invalid promotion type." };
        data.type = body.type;
    }
    if (body.theme !== undefined) {
        if (!PROMOTION_THEMES.includes(body.theme)) return { error: "Invalid colour theme." };
        data.theme = body.theme;
    }
    if (body.description !== undefined) {
        const d = str(body.description);
        if (d.length > 240) return { error: "Description must be 240 characters or fewer." };
        data.description = d;
    }
    if (body.badge !== undefined) {
        const b = str(body.badge);
        if (b.length > 24) return { error: "Badge must be 24 characters or fewer." };
        data.badge = b;
    }
    if (body.coupon_code !== undefined) {
        const c = str(body.coupon_code).toUpperCase();
        if (c && !/^[A-Z0-9]{3,20}$/.test(c)) return { error: "Coupon code must be 3–20 letters or numbers." };
        data.coupon_code = c;
    }
    if (body.cta_label !== undefined) {
        const l = str(body.cta_label);
        if (l.length > 24) return { error: "Button text must be 24 characters or fewer." };
        data.cta_label = l;
    }
    if (body.cta_link !== undefined) {
        const l = str(body.cta_link);
        if (!isValidLink(l)) return { error: "Button link must be an app path like /book or a full https:// link." };
        data.cta_link = l;
    }
    if (body.image !== undefined) {
        const img = str(body.image);
        if (!isValidImage(img)) return { error: "Image must be a PNG/JPG/WebP under 1 MB or an https:// URL." };
        data.image = img;
    }
    if (body.active !== undefined) data.active = Boolean(body.active);
    if (body.priority !== undefined) {
        const p = Number(body.priority);
        if (!Number.isFinite(p)) return { error: "Order must be a number." };
        data.priority = Math.round(p);
    }

    const starts = parseOptionalDate(body.starts_at);
    const ends = parseOptionalDate(body.ends_at);
    if (starts === "invalid" || ends === "invalid") return { error: "Invalid schedule dates." };
    if (starts !== undefined) data.starts_at = starts;
    if (ends !== undefined) data.ends_at = ends;

    return { data };
}

/** Admin list omits the (possibly large) image body; `has_image` tells the UI one exists. */
const LIST_PROJECTION = { image: 0 };

// GET /api/admin/promotions
export const listPromotions = async (req, res) => {
    try {
        const [promotions, withImages] = await Promise.all([
            Promotion.find({}, LIST_PROJECTION).sort({ priority: 1, createdAt: -1 }).lean(),
            Promotion.find({ image: { $ne: "" } }, { _id: 1 }).lean(),
        ]);
        const imageIds = new Set(withImages.map((p) => String(p._id)));
        return res.status(200).json({
            promotions: promotions.map((p) => ({ ...p, has_image: imageIds.has(String(p._id)) })),
            total: promotions.length,
        });
    } catch (error) {
        console.error("Admin listPromotions error:", error);
        return res.status(500).json({ message: "Failed to fetch promotions." });
    }
};

// GET /api/admin/promotions/:id  (includes image)
export const getPromotion = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid promotion ID." });
        const promotion = await Promotion.findById(id).lean();
        if (!promotion) return res.status(404).json({ message: "Promotion not found." });
        return res.status(200).json({ promotion });
    } catch (error) {
        console.error("Admin getPromotion error:", error);
        return res.status(500).json({ message: "Failed to fetch promotion." });
    }
};

// POST /api/admin/promotions
export const createPromotion = async (req, res) => {
    try {
        const { error, data } = readBody(req.body || {}, { partial: false });
        if (error) return res.status(400).json({ message: error });
        if (data.starts_at && data.ends_at && data.ends_at < data.starts_at) {
            return res.status(400).json({ message: "End date must be after the start date." });
        }
        const promotion = await Promotion.create(data);
        const { image, ...rest } = promotion.toObject();
        return res.status(201).json({ message: "Promotion created.", promotion: { ...rest, has_image: !!image } });
    } catch (error) {
        console.error("Admin createPromotion error:", error);
        return res.status(500).json({ message: "Failed to create promotion." });
    }
};

// PATCH /api/admin/promotions/:id
export const updatePromotion = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid promotion ID." });

        const promotion = await Promotion.findById(id);
        if (!promotion) return res.status(404).json({ message: "Promotion not found." });

        const { error, data } = readBody(req.body || {}, { partial: true });
        if (error) return res.status(400).json({ message: error });

        promotion.set(data);
        if (promotion.starts_at && promotion.ends_at && promotion.ends_at < promotion.starts_at) {
            return res.status(400).json({ message: "End date must be after the start date." });
        }
        await promotion.save();

        const { image, ...rest } = promotion.toObject();
        return res.status(200).json({ message: "Promotion updated.", promotion: { ...rest, has_image: !!image } });
    } catch (error) {
        console.error("Admin updatePromotion error:", error);
        return res.status(500).json({ message: "Failed to update promotion." });
    }
};

// PATCH /api/admin/promotions/:id/toggle
export const togglePromotion = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid promotion ID." });
        const promotion = await Promotion.findById(id, LIST_PROJECTION);
        if (!promotion) return res.status(404).json({ message: "Promotion not found." });
        promotion.active = !promotion.active;
        await promotion.save();
        return res.status(200).json({
            message: `"${promotion.title}" ${promotion.active ? "is now live" : "is hidden"}.`,
            promotion,
        });
    } catch (error) {
        console.error("Admin togglePromotion error:", error);
        return res.status(500).json({ message: "Failed to toggle promotion." });
    }
};

// DELETE /api/admin/promotions/:id
export const deletePromotion = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid promotion ID." });
        const promotion = await Promotion.findByIdAndDelete(id, { projection: LIST_PROJECTION });
        if (!promotion) return res.status(404).json({ message: "Promotion not found." });
        return res.status(200).json({ message: `"${promotion.title}" deleted.` });
    } catch (error) {
        console.error("Admin deletePromotion error:", error);
        return res.status(500).json({ message: "Failed to delete promotion." });
    }
};
