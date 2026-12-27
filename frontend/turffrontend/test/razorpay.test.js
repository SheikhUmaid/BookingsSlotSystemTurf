import assert from "node:assert/strict";
import test from "node:test";
import { loadRazorpayCheckout } from "../src/services/razorpay.service.js";

function mockBrowser(t) {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const scripts = new Set();
    globalThis.window = {};
    globalThis.document = {
        createElement: () => ({ remove() { scripts.delete(this); } }),
        head: { appendChild: script => scripts.add(script) },
    };
    t.after(() => {
        delete globalThis.window;
        delete globalThis.document;
    });
    return () => {
        assert.equal(scripts.size, 1);
        return [...scripts][0];
    };
}

test("slot selection and Pay share one download and one retry", async t => {
    const currentScript = mockBrowser(t);
    const preload = loadRazorpayCheckout();
    currentScript().onerror();
    await Promise.resolve();
    assert.equal(loadRazorpayCheckout(), preload);
    t.mock.timers.tick(600);
    await Promise.resolve();
    window.Razorpay = class {};
    currentScript().onload();
    assert.equal(await preload, window.Razorpay);
    assert.equal(await loadRazorpayCheckout(), window.Razorpay);
});

test("a stalled script and an invalid retry leave checkout ready for a fresh tap", async t => {
    const currentScript = mockBrowser(t);
    const checkout = loadRazorpayCheckout();
    t.mock.timers.tick(10000);
    await Promise.resolve();
    t.mock.timers.tick(600);
    await Promise.resolve();
    currentScript().onload();
    await assert.rejects(checkout, /Razorpay couldn't load/);

    const next = loadRazorpayCheckout();
    window.Razorpay = class {};
    currentScript().onload();
    assert.equal(await next, window.Razorpay);
});
