import express from "express";
import Promotion from "../models/promotion.model.js";

const router = express.Router();

/**
 * GET /api/promotions
 * Live banners for the customer app home screen: active, and inside their
 * schedule window (if one is set). Ordered by the admin's priority.
 */
router.get("/", async (req, res) => {
    try {
        const now = new Date();
        const promotions = await Promotion.find({
            active: true,
            $and: [
                { $or: [{ starts_at: null }, { starts_at: { $lte: now } }] },
                { $or: [{ ends_at: null }, { ends_at: { $gte: now } }] },
            ],
        })
            .select("type title description badge coupon_code cta_label cta_link image theme ends_at")
            .sort({ priority: 1, createdAt: -1 })
            .limit(10)
            .lean();

        res.set("Cache-Control", "no-store");
        return res.status(200).json({ promotions });
    } catch (error) {
        console.error("getPromotions error:", error);
        return res.status(500).json({ message: "Unable to load promotions." });
    }
});

export default router;
