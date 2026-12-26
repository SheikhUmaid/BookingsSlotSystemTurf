import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import Booking from "../models/booking.model.js";
import Setting from "../models/setting.model.js";
import Payment from "../models/payment.model.js";
import { toPublicVenue } from "../utils/venue.js";
import { updateSettings } from "../controllers/admin/settings.controller.js";

process.env.RAZORPAY_KEY_ID = "test";
process.env.RAZORPAY_KEY_SECRET = "test";
process.env.RAZORPAY_WEBHOOK_SECRET = "test";
const { default: gateway } = await import("../config/razorpay.config.js");
const { createPaymentOrder, razorpayWebhook } = await import("../controllers/payment.controller.js");

function response() {
    return {
        code: 200,
        status(code) { this.code = code; return this; },
        json(data) { this.data = data; },
        send(data) { this.data = data; }
    };
}

test("admin sets a fixed advance and can toggle it without losing the amount", async t => {
    const settings = new Setting();
    t.mock.method(Setting, "findOne", async () => settings);
    t.mock.method(settings, "save", () => settings.validate());
    const update = async body => {
        const res = response();
        await updateSettings({ body }, res);
        return res.code;
    };
    assert.equal(toPublicVenue({ allow_partial_payments: true }).partial_payment_amount, 0);
    assert.equal(await update({ allow_partial_payments: true }), 400);
    for (const amount of [null, "", 0, -1, 1.5, true, Number.MAX_SAFE_INTEGER]) {
        assert.equal(await update({ partial_payment_amount: amount }), 400);
    }
    assert.equal(await update({ allow_partial_payments: true, partial_payment_amount: 250 }), 200);
    assert.equal(toPublicVenue(settings).partial_payment_amount, 250);
    assert.equal(await update({ allow_partial_payments: false }), 200);
    assert.equal(toPublicVenue(settings).partial_payment_amount, 0);
    assert.equal(await update({ allow_partial_payments: true }), 200);
    assert.equal(toPublicVenue(settings).partial_payment_amount, 250);
});

test("a booking at or below the advance cannot create a partial order", async t => {
    const settings = { allow_partial_payments: true, partial_payment_amount: 250 };
    t.mock.method(Setting, "findOne", () => ({ select: () => ({ lean: async () => settings }) }));
    const create = t.mock.method(gateway.orders, "create", async () => {});
    const booking = { _id: "123456789012345678901234", status: "pending", amount_paid: 0 };
    t.mock.method(Booking, "findOne", async () => booking);
    for (const total of [249.99, 250]) {
        booking.total_payable = total;
        const res = response();
        await createPaymentOrder({ user: { id: "customer" }, body: { bookingId: booking._id, paymentType: "partial" } }, res);
        assert.equal(res.code, 400);
    }
    assert.equal(create.mock.callCount(), 0);
});

for (const [paymentType, total, amount, status] of [
    ["partial", 1000.50, 25000, "partial"],
    ["partial", 1500, 25000, "partial"],
    ["full", 1000.50, 100050, "paid"]
]) {
    test(`${paymentType} order, retry and capture for ₹${total}`, async t => {
        const booking = {
            _id: "123456789012345678901234", total_payable: total,
            status: "pending", amount_paid: 0, expires_at: new Date(Date.now() + 60000),
            async save() {}
        };
        const settings = { allow_partial_payments: false, partial_payment_amount: 250 };
        t.mock.method(Setting, "findOne", () => ({ select: () => ({ lean: async () => settings }) }));
        t.mock.method(Booking, "findOne", async () => booking);
        t.mock.method(Booking, "updateOne", async (_, changes) => {
            Object.assign(booking, changes.$set);
            return { modifiedCount: 1 };
        });
        const create = t.mock.method(gateway.orders, "create", async options => ({ ...options, id: "order_1" }));
        const ledger = t.mock.method(Payment, "create", async () => {});
        async function order(type) {
            const res = response();
            await createPaymentOrder({ user: { id: "customer" }, body: { bookingId: booking._id, paymentType: type } }, res);
            return res;
        }
        assert.equal(toPublicVenue(settings).partial_payment_amount, 0);
        assert.equal((await order("partial")).code, 400);
        settings.allow_partial_payments = paymentType === "partial";
        if (settings.allow_partial_payments) assert.equal(toPublicVenue(settings).partial_payment_amount, 250);
        assert.equal((await order(paymentType)).data.amount, amount);
        assert.equal((await order(paymentType)).data.order_id, "order_1");
        assert.equal(create.mock.callCount(), 1);

        const entity = { id: "pay_1", order_id: "order_1", currency: "INR", amount, status: "captured" };
        const body = Buffer.from(JSON.stringify({ event: "payment.captured", payload: { payment: { entity } } }));
        const headers = { "x-razorpay-signature": createHmac("sha256", "test").update(body).digest("hex") };
        await razorpayWebhook({ body, headers }, response());
        await razorpayWebhook({ body, headers }, response());
        assert.equal(booking.status, status);
        assert.equal(booking.amount_paid, amount / 100);
        assert.equal(ledger.mock.callCount(), 1);
        assert.ok((await order(paymentType)).code >= 400);
    });
}
