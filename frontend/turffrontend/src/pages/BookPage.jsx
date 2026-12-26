import TurfBookingCard from "../components/booking/TurfBookingCard";
import SportSelection from "../components/booking/SelectSport";
import PitchEnclosure from "../components/booking/SelectPitch";
import DateSelector from "../components/booking/SelectDate";
import TimeSlotSelection from "../components/booking/SelectTimeSlot";
import PriceBreakdownModal from "../components/booking/PriceBreakdown";
import CheckoutBar from "../components/booking/CheckoutBar";
import CouponCode from "../components/booking/CouponCode";
import { useSports } from "../hooks/useSports";
import { usePitches } from "../hooks/usePitches";
import { useLicence } from "../hooks/useLicence";
import { useVenue } from "../hooks/useVenue";
import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import LoginModal from "../components/shared/LoginModal";
import toast from "react-hot-toast"
import { isLoggedIn } from "../services/auth.service";
import { createBooking, createOrder, verifyCoupon } from "../services/api.service";

const RAZORPAY_CHECKOUT_URL = "https://checkout.razorpay.com/v1/checkout.js";

function loadRazorpayCheckout() {
    if (window.Razorpay) {
        return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
        const existingScript = document.querySelector(`script[src="${RAZORPAY_CHECKOUT_URL}"]`);
        const script = existingScript || document.createElement("script");

        script.onload = () => resolve();
        script.onerror = () => {
            script.remove();
            reject(new Error("Unable to load Razorpay Checkout."));
        };

        if (!existingScript) {
            script.src = RAZORPAY_CHECKOUT_URL;
            script.async = true;
            document.body.appendChild(script);
        }
    });
}


export default function BookPage() {
    const [showBreakdown, setShowBreakdown] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [selectedSport, setSelectedSport] = useState(null);
    const { sports } = useSports();
    const { pitches, loading: pitchesLoading } = usePitches();
    const { hasFeature, bookingOpen, paymentsOpen } = useLicence();
    const pending = useRef(null);
    const { venue, venueName } = useVenue();
    const depositPaise = (venue?.partial_payment_amount ?? 0) * 100;
    const couponsEnabled = hasFeature("coupons");
    // Coupon carried over from a home-screen promotion banner.
    const [searchParams] = useSearchParams();
    const promoCoupon = (searchParams.get("coupon") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
    // Booking needs the venue to be accepting bookings AND online payments (checkout is Razorpay).
    const unavailableReason = !bookingOpen
        ? "Online booking is currently unavailable for this venue. Please contact the venue to book."
        : !paymentsOpen
            ? "Online payment isn't available for this venue right now. Please contact the venue to book."
            : null;
    const [selectedPitch, setSelectedPitch] = useState(null);
    const [basePrice, setBasePrice] = useState(0);
    const [price, setPrice] = useState(0)
    const [loginModalOpenState, setLoginModalOpenState] = useState(false)
    const serviceRef = useRef(null);
    const timeSlotRef = useRef(null);
    const pitchRef = useRef(null);
    const [appliedCoupon, setAppliedCoupon] = useState(null);
    const [couponLoading, setCouponLoading] = useState(false);
    // Today's date in the user's LOCAL timezone (YYYY-MM-DD).
    // Don't use toISOString(): it returns the UTC date, which in IST is
    // still "yesterday" between 00:00 and 05:30.
    const today = new Date();
    const isoDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    const [date, setDate] = useState(isoDate);
    const [jsonData, setJsonData] = useState({
        date: isoDate,
        service: null,
        time_slots: [],
        coupon_code: ""
    });

    const handleSportChange = (sportId) => {
        setSelectedSport(sportId);
        setJsonData((prev) => ({
            ...prev,
            service: sportId,
        }));
    };

    const handlePitchChange = (pitchId) => {
        if (pitchId === activePitch) return;
        setSelectedPitch(pitchId);
        setBasePrice(0);
        setPrice(0);
        setAppliedCoupon(null);

        setJsonData((prev) => ({
            ...prev,
            time_slots: [],
            coupon_code: ""
        }));
    };

    // Default to the first pitch until the user picks one
    const activePitch = selectedPitch ?? pitches[0]?._id ?? null;
    const selectedPitchDetails = pitches.find((p) => p._id === activePitch);

    const handleDateChange = (newDate) => {
        if (newDate === date) return;
        setDate(newDate);
        setBasePrice(0);
        setPrice(0);
        setAppliedCoupon(null);

        setJsonData((prev) => ({
            ...prev,
            date: newDate,
            time_slots: [],
            coupon_code: ""
        }));
    };

    const handleTimeSlotChange = ({ time_slots, price }) => {
        setBasePrice(price);
        setPrice(price);
        setAppliedCoupon(null);

        setJsonData((prev) => ({
            ...prev,
            time_slots,
            coupon_code: "",
        }));
    };

    function getHeldSlotIds() {
        const hold = pending.current;
        if (hold?.pitch !== activePitch || hold?.date?.slice(0, 10) !== date ||
            Date.parse(hold.expires_at) <= Date.now()) return [];
        return hold.time_slots;
    }

    async function onProceed(paymentType) {
        if (isProcessing || couponLoading) return;
        if (unavailableReason) {
            toast.error(unavailableReason);
            return;
        }
        if (jsonData.service === null) {
            //sroll to the component
            serviceRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "center",
            });
            toast.error("Please select game")

            return;
        }
        if (!activePitch) {
            pitchRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "center",
            });
            toast.error("Please select a pitch")
            return;
        }
        if (!jsonData.time_slots?.length) {

            timeSlotRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "center",
            });
            toast.error("Please select at least one time slot")
            return;
        }

        if (!isLoggedIn()) {
            setLoginModalOpenState(true);
            return;
        }

        try {
            setIsProcessing(true);
            await loadRazorpayCheckout();

            const payload = { ...jsonData, pitch: activePitch };
            if (!couponsEnabled) delete payload.coupon_code;
            const selection = JSON.stringify(payload);
            if (pending.current?.selection !== selection || Date.parse(pending.current.expires_at) <= Date.now()) {
                const { data } = await createBooking(payload);
                if (!data.booking?._id) throw new Error("Booking was created without an ID.");
                pending.current = { ...data.booking, selection };
            }

            const booking = pending.current;
            const total = Math.round(price * 100);
            if (Math.round(booking.total_payable * 100) !== total) {
                throw new Error("Booking price changed. Refresh to review the new total.");
            }
            const { data: order } = await createOrder({ bookingId: booking._id, paymentType });
            const expected = paymentType === "partial" ? depositPaise : total;
            if (order.amount !== expected || order.currency !== "INR") {
                throw new Error("Payment amount changed. Refresh to review the new amount.");
            }
            const checkout = new window.Razorpay({
                key: order.key_id,
                amount: order.amount,
                currency: order.currency,
                order_id: order.order_id,
                name: venueName,
                description: paymentType === "partial" ? "Booking deposit" : "Booking payment",
                handler: () => {
                    setIsProcessing(false);
                    toast.success("Payment submitted. Your booking will update once payment is confirmed.");
                    window.location.href = "/bookings"
                },
                modal: {
                    ondismiss: () => setIsProcessing(false),
                },
            });

            checkout.on("payment.failed", (event) => {
                setIsProcessing(false);
                toast.error(event.error?.description || "Payment failed. Please try again.");
            });

           
            checkout.open();
        } catch (error) {
            setIsProcessing(false);
            toast.error(
                error.response?.data?.message || error.message || "Unable to start payment. Please try again."
            );
        }
    }


    async function applyCouponCode(coupon) {
        setCouponLoading(true);
        try {
            const res = await verifyCoupon(coupon);

            if (!res.data.active) {
                throw new Error(res.data.message || "This coupon is not active.");
            }

            setAppliedCoupon({ code: coupon });
            setPrice(Math.round((basePrice - basePrice * res.data.discount_percentage / 100) * 100) / 100);
            setJsonData((prev) => ({ ...prev, coupon_code: coupon }));
        } finally {
            setCouponLoading(false);
        }
    }
    return (

        <div className="min-h-screen bg-[#111315]">
            <TurfBookingCard />
            {unavailableReason && (
                <div role="status" className="mx-4 mt-3 flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-400/10 p-3 text-xs leading-5 text-amber-200">
                    <span className="material-symbols-outlined text-[16px]">info</span>
                    <span>{unavailableReason}</span>
                </div>
            )}
            <div ref={serviceRef}>
                <SportSelection sports={sports} handleSportChange={handleSportChange} selectedSport={selectedSport} />
            </div>

            <div ref={pitchRef}>
                <PitchEnclosure
                    pitches={pitches}
                    loading={pitchesLoading}
                    selectedPitch={activePitch}
                    onPitchChange={handlePitchChange}
                />
            </div>

            <DateSelector onDateChange={handleDateChange} />
            <div ref={timeSlotRef}>

                <TimeSlotSelection key={date + activePitch} date={date} pitch={activePitch}
                    onSlotChange={handleTimeSlotChange} getHeldSlotIds={getHeldSlotIds} />
            </div>

            <CheckoutBar
                disabled={Boolean(unavailableReason)}
                isProcessing={isProcessing}
                couponLoading={couponLoading}
                date={date}
                pitch={selectedPitchDetails?.name ?? "Select pitch"}
                slotPrice={price}
                depositPaise={depositPaise}
                onDetailsClick={() => setShowBreakdown(true)}
                onProceed={onProceed}
            />


            {couponsEnabled && (
                <CouponCode
                    appliedCoupon={appliedCoupon}
                    loading={couponLoading}
                    initialCode={promoCoupon}
                    onApply={applyCouponCode}
                    onRemove={async () => {
                        setAppliedCoupon(null);
                        setPrice(basePrice);
                        setJsonData((prev) => ({ ...prev, coupon_code: "" }));
                    }}
                />
            )}





            <div className="h-44"></div>

            <PriceBreakdownModal isOpen={showBreakdown} onClose={() => setShowBreakdown(false)} slotPrice={price} />

            <LoginModal isOpen={loginModalOpenState} onClose={() => setLoginModalOpenState(false)} />

        </div>


    );
}
