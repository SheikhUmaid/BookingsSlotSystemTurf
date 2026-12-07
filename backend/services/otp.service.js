import crypto from "crypto";
import jwt from "jsonwebtoken";
import User from "../models/user.model.js";

/**
 * Customer sign-in codes.
 *
 * The code is generated here, sent by SMS, and stored only as an HMAC on the user.
 * The client gets a short-lived "request token" that names the pending request
 * (user id + request id) but never contains the code, so the code can't be read
 * from the network response.
 */

export const OTP_TTL_MS = 5 * 60 * 1000;      // code is valid for 5 minutes
export const OTP_RESEND_MS = 30 * 1000;        // at most one SMS per number every 30 s
export const OTP_MAX_ATTEMPTS = 5;             // wrong guesses before the code is void

const OTP_FIELDS = "+otp_request_id +otp_hash +otp_expires_at +otp_attempts +otp_sent_at";
const TOKEN_PURPOSE = "otp_login";

export class OtpError extends Error {
    constructor(status, message, extra = {}) {
        super(message);
        this.status = status;
        this.extra = extra;
    }
}

const hashCode = (requestId, code) =>
    crypto.createHmac("sha256", process.env.JWT_SECRET).update(`${requestId}:${code}`).digest("hex");

const sameHash = (a, b) => {
    const x = Buffer.from(a || "", "hex");
    const y = Buffer.from(b || "", "hex");
    return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y);
};

const clearOtp = (user) => {
    user.otp_request_id = undefined;
    user.otp_hash = undefined;
    user.otp_expires_at = undefined;
    user.otp_attempts = undefined;
};

/**
 * Create a pending code for this phone (creating the customer if new).
 * Returns { code, token, user }; the caller sends `code` by SMS and gives `token` to the client.
 * Throws OtpError(429) when a code was sent to this number too recently.
 */
export async function createOtp(phone) {
    let user = await User.findOne({ phone }).select(OTP_FIELDS);
    if (!user) user = new User({ phone });

    const now = Date.now();
    const lastSent = user.otp_sent_at?.getTime() ?? 0;
    if (now - lastSent < OTP_RESEND_MS) {
        const retryAfter = Math.ceil((OTP_RESEND_MS - (now - lastSent)) / 1000);
        throw new OtpError(429, `Please wait ${retryAfter}s before requesting another code.`, { retryAfter });
    }

    const code = crypto.randomInt(100000, 1000000).toString();
    const requestId = crypto.randomBytes(16).toString("hex");

    user.otp_request_id = requestId;
    user.otp_hash = hashCode(requestId, code);
    user.otp_expires_at = new Date(now + OTP_TTL_MS);
    user.otp_attempts = 0;
    user.otp_sent_at = new Date(now);
    await user.save();

    const token = jwt.sign(
        { id: user._id, rid: requestId, purpose: TOKEN_PURPOSE },
        process.env.JWT_SECRET,
        { expiresIn: Math.floor(OTP_TTL_MS / 1000) }
    );

    return { code, token, user };
}

/** Undo a pending code whose SMS could not be sent, so the user can retry at once. */
export async function cancelOtp(user) {
    clearOtp(user);
    user.otp_sent_at = undefined;
    await user.save();
}

/**
 * Check a code against the pending request named by `token`.
 * Returns the user on success (the code is used up). Throws OtpError otherwise.
 */
export async function verifyOtp(token, code) {
    let payload;
    try {
        payload = jwt.verify(String(token), process.env.JWT_SECRET);
    } catch {
        throw new OtpError(400, "This code has expired. Please request a new one.");
    }
    if (payload.purpose !== TOKEN_PURPOSE || !payload.rid) {
        throw new OtpError(400, "Invalid verification request. Please request a new code.");
    }

    const user = await User.findById(payload.id).select(OTP_FIELDS);
    // A newer code replaces the old one: only the latest request can be used.
    if (!user || !user.otp_hash || user.otp_request_id !== payload.rid) {
        throw new OtpError(400, "This code is no longer valid. Please request a new one.");
    }
    if (!user.otp_expires_at || user.otp_expires_at.getTime() < Date.now()) {
        clearOtp(user);
        await user.save();
        throw new OtpError(400, "This code has expired. Please request a new one.");
    }

    // Count the attempt atomically so parallel guesses can't exceed the limit.
    const counted = await User.findOneAndUpdate(
        { _id: user._id, otp_request_id: payload.rid, otp_attempts: { $lt: OTP_MAX_ATTEMPTS } },
        { $inc: { otp_attempts: 1 } },
        { returnDocument: "after", projection: { otp_attempts: 1 } }
    );
    if (!counted) {
        clearOtp(user);
        await user.save();
        throw new OtpError(429, "Too many wrong attempts. Please request a new code.");
    }

    if (!sameHash(user.otp_hash, hashCode(payload.rid, String(code).trim()))) {
        const left = OTP_MAX_ATTEMPTS - counted.otp_attempts;
        if (left <= 0) {
            clearOtp(user);
            await user.save();
            throw new OtpError(429, "Too many wrong attempts. Please request a new code.");
        }
        throw new OtpError(400, `Incorrect code. ${left} attempt${left === 1 ? "" : "s"} left.`);
    }

    // Single use: a correct code can't be replayed.
    const used = await User.findOneAndUpdate(
        { _id: user._id, otp_request_id: payload.rid },
        { $unset: { otp_request_id: 1, otp_hash: 1, otp_expires_at: 1, otp_attempts: 1 } }
    );
    if (!used) {
        throw new OtpError(400, "This code is no longer valid. Please request a new one.");
    }

    return User.findById(user._id);
}
