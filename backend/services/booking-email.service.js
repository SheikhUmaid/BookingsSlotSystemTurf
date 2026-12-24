import nodemailer from "nodemailer";
import Booking from "../models/booking.model.js";
import Payment from "../models/payment.model.js";

const MAX_ATTEMPTS = 3;
const RETRY_MS = 2 * 60 * 1000;

export function bookingEmailEnabled() {
    const { SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_FROM, BOOKING_NOTIFICATION_TO } = process.env;
    return Boolean(SMTP_HOST && SMTP_USER && SMTP_PASS && SMTP_FROM && BOOKING_NOTIFICATION_TO);
}

async function sendBookingEmail(booking) {
    const port = Number(process.env.SMTP_PORT || 587);
    const transport = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        requireTLS: port !== 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 30000,
    });
    const ref = `BK-${String(booking._id).slice(-4).toUpperCase()}`;
    const date = booking.date.toISOString().slice(0, 10);
    const slots = booking.time_slots.map(s => `${s.start_time}–${s.end_time}`).sort().join(", ");
    const money = value => `₹${value.toFixed(2)}`;
    await transport.sendMail({
        from: process.env.SMTP_FROM,
        to: process.env.BOOKING_NOTIFICATION_TO,
        subject: `New online booking ${ref} for ${date}`,
        text: [
            `Booking ${ref} confirmed for ${date}`,
            `Time (IST)    ${slots || "Unavailable"}`,
            `Sport         ${booking.service?.name || "Unavailable"}`,
            `Pitch         ${booking.pitch?.name || "Unavailable"}`,
            `Customer      ${booking.user?.name || "Guest"}`,
            `Phone         ${booking.user?.phone || "Unavailable"}`,
            "",
            `Total         ${money(booking.total_payable)}`,
            `Paid          ${money(booking.amount_paid)}`,
            `Balance       ${money(Math.max(0, booking.total_payable - booking.amount_paid))}`,
            `Booking ID    ${booking._id}`,
        ].join("\n"),
    });
}

// Claim a single queued message. The next due time also lets another worker
// recover it if the process exits while talking to SMTP.
export async function deliverBookingEmail(paymentId) {
    if (!bookingEmailEnabled()) return;
    const payment = await Payment.findOneAndUpdate(
        { _id: paymentId, booking_email_due: { $lte: new Date() } },
        {
            $inc: { booking_email_attempts: 1 },
            $set: { booking_email_due: new Date(Date.now() + RETRY_MS) },
        },
        { returnDocument: "after", timestamps: false }
    ).select("booking +booking_email_attempts").lean();
    if (!payment) return;

    try {
        const booking = await Booking.findOne({
            _id: payment.booking, source: "online", status: { $in: ["paid", "partial"] },
        })
            .populate("user", "name phone")
            .populate("service", "name")
            .populate("pitch", "name")
            .populate("time_slots", "start_time end_time")
            .lean();
        if (booking) await sendBookingEmail(booking);
    } catch (error) {
        // SMTP errors can contain credentials or customer details.
        console.error("[Booking email] Delivery failed", String(payment.booking), payment.booking_email_attempts, error.code);
        if (payment.booking_email_attempts < MAX_ATTEMPTS) return;
    }
    await Payment.updateOne(
        { _id: paymentId, booking_email_attempts: payment.booking_email_attempts },
        { $unset: { booking_email_due: 1 } },
        { timestamps: false }
    );
}

export async function retryBookingEmails() {
    if (!bookingEmailEnabled()) return;
    const due = await Payment.find({ booking_email_due: { $lte: new Date() } })
        .sort({ booking_email_due: 1 }).limit(10).select("_id").lean();
    for (const payment of due) await deliverBookingEmail(payment._id);
}
