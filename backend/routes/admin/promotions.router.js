import express from "express";
import {
    listPromotions,
    getPromotion,
    createPromotion,
    updatePromotion,
    togglePromotion,
    deletePromotion,
} from "../../controllers/admin/promotions.controller.js";

const router = express.Router();

// GET    /api/admin/promotions
router.get("/", listPromotions);
// POST   /api/admin/promotions
router.post("/", createPromotion);
// GET    /api/admin/promotions/:id
router.get("/:id", getPromotion);
// PATCH  /api/admin/promotions/:id/toggle
router.patch("/:id/toggle", togglePromotion);
// PUT / PATCH /api/admin/promotions/:id
router.put("/:id", updatePromotion);
router.patch("/:id", updatePromotion);
// DELETE /api/admin/promotions/:id
router.delete("/:id", deletePromotion);

export default router;
