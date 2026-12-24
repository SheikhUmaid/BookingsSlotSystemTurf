import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { once } from "node:events";
import Booking from "../models/booking.model.js";
import Payment from "../models/payment.model.js";
import router from "../routes/admin/bookings.router.js";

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
