import mongoose from "mongoose";

const adminSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  otp: String,
  otpExpires: Date,
  resetToken: String,
  resetTokenExpiry: Date,
});

export default mongoose.model("Admin", adminSchema);