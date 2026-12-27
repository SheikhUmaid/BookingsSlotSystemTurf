const CHECKOUT_URL = "https://checkout.razorpay.com/v1/checkout.js";
const LOAD_TIMEOUT_MS = 10000;
let loading = null;

function loadScript() {
    if (typeof window.Razorpay === "function") return Promise.resolve(window.Razorpay);

    return new Promise((resolve, reject) => {
        const script = document.createElement("script");
        const timeout = setTimeout(fail, LOAD_TIMEOUT_MS);

        function fail() {
            clearTimeout(timeout);
            script.onload = script.onerror = null;
            script.remove();
            reject(new Error(
                "Razorpay couldn't load. Check your connection and tap Pay again, or open this page in Chrome or Safari."
            ));
        }

        script.onload = () => {
            if (typeof window.Razorpay !== "function") return fail();
            clearTimeout(timeout);
            resolve(window.Razorpay);
        };
        script.onerror = fail;
        script.src = CHECKOUT_URL;
        script.async = true;
        document.head.appendChild(script);
    });
}

export function loadRazorpayCheckout() {
    // Slot selection and Pay can overlap. Share the retry, never retry a payment.
    if (!loading) {
        loading = loadScript()
            .catch(async () => {
                await new Promise(resolve => setTimeout(resolve, 600));
                return loadScript();
            })
            .finally(() => { loading = null; });
    }
    return loading;
}
