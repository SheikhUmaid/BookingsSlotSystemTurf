import User from "../models/user.model.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { getLicence } from "../services/licence.service.js";
import { featureDeniedBody } from "../middlewares/licence.middleware.js";
import {sendOtp} from "../utils/otp.js";
import { createOtp, cancelOtp, verifyOtp, OtpError } from "../services/otp.service.js";

const adminLogin = async (req, res) => {
    try {
        const { identifier, phone, email, password } = req.body;
        const loginIdentifier = identifier || phone || email;

        if (!loginIdentifier || !password) {
            return res.status(400).json({ message: "Identifier (phone or email) and password are required" });
        }

        const user = await User.findOne({
            $or: [{ phone: loginIdentifier }, { email: loginIdentifier.toLowerCase() }],
            role: { $in: ["admin", "staff"] },
        });

        if (!user) {
            return res.status(401).json({ message: "Invalid credentials or not authorized as admin" });
        }

        let isMatch = false;
        if (user.password) {
            if (user.password.startsWith("$2b$") || user.password.startsWith("$2a$")) {
                isMatch = await bcrypt.compare(password, user.password);
            } else {
                isMatch = user.password === password;
            }
        }

        if (!isMatch) {
            return res.status(401).json({ message: "Invalid credentials" });
        }

        // Staff accounts are kept on downgrade but can only sign in while the plan includes them.
        if (user.role === "staff") {
            const { plan } = await getLicence();
            if (plan?.features?.staffManagement !== true) {
                return res.status(403).json(featureDeniedBody("staffManagement", plan));
            }
        }

        const accessToken = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
            expiresIn: "180d",
        });
        user.accessToken = accessToken;
        await user.save();

        res.cookie("accessToken", accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "none",
            maxAge: 180 * 24 * 60 * 60 * 1000,
        });

        return res.status(200).json({
            message: user.role === "staff" ? "Staff login successful" : "Admin login successful",
            accessToken,
            user: {
                id: user._id,
                name: user.name || "Admin",
                email: user.email,
                phone: user.phone,
                role: user.role,
            },
        });
    } catch (error) {
        console.error("Admin login error:", error);
        return res.status(500).json({ message: "Internal server error", error: error.message });
    }
};

const sendOTP = async (req, res) => {
    try {
        const phone = String(req.body?.phone ?? "").replace(/\D/g, "");
        if (!/^\d{10,15}$/.test(phone)) {
            return res.status(400).json({ message: "Enter a valid mobile number" });
        }

        // The code never leaves the server except by SMS; the token only names the request.
        const { code, token, user } = await createOtp(phone);
        if (process.env.NODE_ENV !== "production") {
            console.log(`[dev] OTP for ${phone}: ${code}`);
        }

        try {
            await sendOtp(phone, code, { channel: "sms", timeout: 10 });
        } catch (error) {
            console.error("Error sending OTP:", error);
            await cancelOtp(user).catch(() => {});
            return res.status(502).json({ message: "Couldn't send the code. Please try again." });
        }

        return res.status(200).json({ message: "OTP sent successfully", token });
    } catch (error) {
        if (error instanceof OtpError) {
            if (error.extra.retryAfter) res.set("Retry-After", String(error.extra.retryAfter));
            return res.status(error.status).json({ message: error.message, ...error.extra });
        }
        console.error("sendOTP error:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
};

const verifyOTP = async (req, res) => {
    try {
        const { token, otp } = req.body ?? {};
        if (!token || !/^\d{6}$/.test(String(otp ?? "").trim())) {
            return res.status(400).json({ message: "Enter the 6-digit code" });
        }

        let user;
        try {
            user = await verifyOtp(token, otp);
        } catch (error) {
            if (error instanceof OtpError) {
                return res.status(error.status).json({ message: error.message });
            }
            throw error;
        }
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const accessToken = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '180d' });
        user.accessToken = accessToken;
        await user.save();

        res.cookie('accessToken', accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'none',
            maxAge: 180 * 24 * 60 * 60 * 1000, // 180 days
        });
        
        res.status(200).json({ message: "OTP verified successfully", accessToken });
    } catch (error) {
        res.status(500).json({ message: "Internal server error", error: error.message });
    }
};



const updateUser = async (req,res)=>{
    try {
        const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
        const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";

        if (!name && !email){
            return res.status(400).json({ message: "Name or email is required" })
        }
        if (name.length > 80){
            return res.status(400).json({ message: "Name is too long" })
        }
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
            return res.status(400).json({ message: "Enter a valid email address" })
        }
        const user = await User.findById(req.user.id);
        if(!user){
            return res.status(404).json({ message: "User not found" })
        }
        if (name){
            user.name = name;
        }
        if (email){
            user.email = email;
        }
        await user.save();
        return res.status(200).json({
            message: "Profile updated successfully",
            user: { name: user.name, email: user.email, phone: user.phone },
        });
    } catch (error) {
        res.status(500).json({ message: "Internal server error", error: error.message });
        
    }
}



const getUser = async (req,res) =>{
    try{
        const user = await User.findById(req.user.id).select("-_id -role -accessToken -__v -password -permissions")
        if(!user){
            return res.status(404).json({ message: "User not found" })
        }
        
        return res.status(200).json(user);
    }catch(error){
        res.status(500).json({ message: "Internal server error", error: error.message });
    }
}

export { adminLogin, sendOTP, verifyOTP, updateUser, getUser };
