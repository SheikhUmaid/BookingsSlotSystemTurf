import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { once } from "node:events";
import Booking from "../models/booking.model.js";
import Payment from "../models/payment.model.js";
import router from "../routes/admin/bookings.router.js";
import Service from "../models/service.model.js";
import Pitch from "../models/pitch.model.js";
import TimeSlot from "../models/time_slot.model.js";
import User from "../models/user.model.js";
import Maintenance from "../models/maintenance.model.js";
import { createAdminBooking } from "../controllers/admin/bookings.controller.js";
import { getAvailableTimeSlots } from "../controllers/time_slot.controller.js";

test("manual bookings reserve the whole range in public availability, or fail as a unit", async t => {
    const pitch = "a".repeat(24);
    const date = "2030-01-02";
    const slots = Array.from({ length: 4 }, (_, i) => ({
        _id: String(i + 1).repeat(24),
        start_time: `${16 + i * 2}:00`,
        end_time: i === 3 ? "00:00" : `${18 + i * 2}:00`,
        price: 1000 + i * 100,
    }));
    const ids = slots.map(s => s._id);
    const saved = [];
    let blocked = [];
    t.mock.method(Service, "findOne", async () => ({ _id: "b".repeat(24) }));
    t.mock.method(Pitch, "findById", () => ({ select: () => ({ lean: async () => ({ _id: pitch }) }) }));
    t.mock.method(User, "findOne", async () => ({ _id: "c".repeat(24), name: "Player" }));
    t.mock.method(TimeSlot, "find", ({ _id }) => {
        if (_id.$nin) return slots.filter(s => !_id.$nin.includes(s._id));
        return { sort: () => ({ lean: async () => slots.filter(s => _id.$in.includes(s._id)) }) };
    });
    t.mock.method(Maintenance, "find", () => ({ lean: async () => blocked }));
    t.mock.method(Booking, "findOne", async query => saved.find(b =>
        b.time_slots.some(id => query.time_slots.$in.includes(String(id)))));
    t.mock.method(Booking, "find", query => ({ select: async () =>
        saved.filter(b => String(b.pitch) === String(query.$or[0].pitch) &&
            b.date >= query.date.$gte && b.date < query.date.$lt && !query.status.$nin.includes(b.status))
    }));
    t.mock.method(Booking.prototype, "save", async function () { saved.push(this); });
    t.mock.method(Booking.prototype, "populate", async () => {});
    const ledger = t.mock.method(Payment, "create", async () => {});
    const response = () => ({
        status(code) { this.code = code; return this; },
        json(data) { this.data = data; return this; },
    });
    const book = time_slots => createAdminBooking({ body: {
        pitch, date, time_slots, customer_name: "Player", customer_phone: "9000000000",
        amount_paid: 1500, payment_type: "partial",
    } }, response());
    const available = async (pitchId = pitch) => {
        const res = await getAvailableTimeSlots({ params: { date }, query: { pitch: pitchId } }, response());
        assert.equal(res.code, 200);
        return res.data.map(s => s._id);
    };

    assert.equal((await book(ids)).code, 400); // eight hours
    assert.equal((await book([ids[0], ids[2]])).code, 400);
    assert.equal((await book([ids[0], ids[0]])).code, 400);
    blocked = [{ start_date: date, end_date: date, start_time: "20:30", end_time: "21:00" }];
    assert.equal((await book(ids.slice(1))).code, 409);
    assert.equal(saved.length, 0);
    blocked = [];
    const result = await book(ids.slice(1).reverse());
    assert.equal(result.code, 201);
    assert.equal(result.data.booking.total_payable, 3600);
    assert.equal(result.data.booking.status, "partial");
    assert.deepEqual(Array.from(saved[0].time_slots, String), ids.slice(1));
    assert.deepEqual(await available(), [ids[0]]);
    assert.deepEqual(await available("d".repeat(24)), ids);
    assert.equal((await book(ids.slice(0, 2))).code, 409);
    assert.equal(saved.length, 1);
    assert.equal(ledger.mock.callCount(), 1);
    saved[0].status = "cancelled";
    assert.deepEqual(await available(), ids);
});

test("only admins can directly delete a paid booking and its ledger is retained", async t => {
    const id = "12345678901234567890abcd";
    const date = new Date("2027-01-01");
    const current = { _id: id, date, amount_paid: 500, status: "paid" };
    const calls = [];
    t.mock.method(Booking, "findById", key => ({ lean: async () => key === id ? current : null }));
    t.mock.method(Payment, "updateMany", async (filter, update) => {
        assert.deepEqual(filter, { booking: id });
        assert.deepEqual(update, { $set: { booking_date: date } });
        calls.push("snapshot");
    });
    t.mock.method(Booking, "findByIdAndDelete", key => ({ lean: async () => {
        assert.equal(key, id);
        calls.push("delete");
        return current;
    }}));

    const app = express();
    // Supply the identity that the parent router normally sets after authentication.
    let role = "staff";
    app.use((req, res, next) => { req.user = { role }; next(); }, router);
    const server = app.listen(0, "127.0.0.1");
    t.after(() => server.close());
    await once(server, "listening");
    const remove = key => fetch(`http://127.0.0.1:${server.address().port}/${key}`, { method: "DELETE" });
    assert.equal((await remove(id)).status, 403);
    role = "admin";
    assert.equal((await remove("bad")).status, 400);
    assert.equal((await remove("0".repeat(24))).status, 404);
    assert.deepEqual(calls, []);
    const result = await remove(id);
    assert.equal(result.status, 200);
    assert.equal((await result.json()).booking_ref, "BK-ABCD");
    assert.deepEqual(calls, ["snapshot", "delete"]);
});
