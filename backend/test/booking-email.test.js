import test from "node:test";
import assert from "node:assert/strict";
import nodemailer from "nodemailer";
import Booking from "../models/booking.model.js";
import Payment from "../models/payment.model.js";
import { recordGatewayPayment } from "../services/payments.service.js";
import { deliverBookingEmail } from "../services/booking-email.service.js";

Object.assign(process.env, {
    SMTP_HOST: "mail.example.test", SMTP_PORT: "587", SMTP_USER: "user", SMTP_PASS: "test",
    SMTP_FROM: "sender@example.test", BOOKING_NOTIFICATION_TO: "alerts@example.test",
});

test("only online captures with configured mail queue an alert", async t => {
    const create = t.mock.method(Payment, "create", async () => ({ _id: "payment" }));
    const claim = t.mock.method(Payment, "findOneAndUpdate", () => ({
        select: () => ({ lean: async () => null }),
    }));
    const record = source => recordGatewayPayment({
        booking: { _id: "booking", user: "customer", source }, amount: 100, reference: "pay_1",
    });
    await record("admin");
    await record("recurring");
    await record("online");
    const password = process.env.SMTP_PASS;
    delete process.env.SMTP_PASS;
    try {
        await record("online");
    } finally {
        process.env.SMTP_PASS = password;
    }
    assert.deepEqual(create.mock.calls.map(c => c.arguments[0].booking_email_due instanceof Date),
        [false, false, true, false]);
    assert.equal(claim.mock.callCount(), 1);
});

test("failed delivery remains queued and a successful retry clears it", async t => {
    let attempt = 0;
    t.mock.method(Payment, "findOneAndUpdate", () => ({
        select: () => ({ lean: async () => ({ booking: "booking", booking_email_attempts: ++attempt }) }),
    }));
    const clear = t.mock.method(Payment, "updateOne", async () => {});
    t.mock.method(Booking, "findOne", () => ({
        populate() { return this; },
        lean: async () => ({
            _id: "bookingabcd", date: new Date("2027-01-01"), total_payable: 500, amount_paid: 200,
            user: { name: "Alex", phone: "1234567890" }, service: { name: "Football" },
            pitch: { name: "North" }, time_slots: [{ start_time: "09:00", end_time: "10:00" }],
        }),
    }));
    const messages = [];
    t.mock.method(nodemailer, "createTransport", options => {
        assert.equal(options.requireTLS, true);
        return { async sendMail(message) {
            if (attempt === 1) throw Object.assign(new Error(), { code: "ETIMEDOUT" });
            messages.push(message);
        }};
    });
    await deliverBookingEmail("payment");
    assert.equal(clear.mock.callCount(), 0);
    await deliverBookingEmail("payment");
    assert.equal(clear.mock.callCount(), 1);
    assert.deepEqual(clear.mock.calls[0].arguments[1], { $unset: { booking_email_due: 1 } });
    assert.equal(messages.length, 1);
    assert.equal(messages[0].from, "sender@example.test");
    assert.equal(messages[0].to, "alerts@example.test");
    assert.match(messages[0].subject, /BK-ABCD.*2027-01-01/);
    assert.match(messages[0].text, /09:00–10:00/);
    assert.match(messages[0].text, /Balance\s+₹300\.00/);
});
