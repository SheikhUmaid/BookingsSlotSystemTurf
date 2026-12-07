import mongoose from "mongoose";


const userSchema = mongoose.Schema({
    name:{
        type: String,
    },
    phone:{
        type: String,
        required: true
    },
    accessToken: {
        type: String 
    },
    email:{
        type: String,
    },
    role:{
        type:String,
        enum:["user","admin","staff"],
        default:"user"
    },
    // Staff only: admin-panel areas this staff member may access
    // (see utils/permissions.js). Only honoured when the plan enables roleBasedAccess.
    permissions:{
        type:[String],
        default: undefined
    },
    password:{
        type:String,
    },
    // Pending sign-in code (see services/otp.service.js). Only a keyed hash is stored;
    // the code itself exists only in the SMS. Hidden from queries unless selected.
    otp_request_id:{ type:String, select:false },
    otp_hash:{ type:String, select:false },
    otp_expires_at:{ type:Date, select:false },
    otp_attempts:{ type:Number, select:false },
    otp_sent_at:{ type:Date, select:false },
})


userSchema.index({ phone: 1 });
userSchema.index({ role: 1, name: 1 });

const User = mongoose.model("User", userSchema);

export default User;