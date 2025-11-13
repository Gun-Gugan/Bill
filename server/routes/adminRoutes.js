import express from "express";
import Admin from "../models/Admin.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import { verifyToken } from "../middleware/auth.js";

const router = express.Router();

// TEST ROUTE
router.get("/", (req, res) => {
  res.json({ success: true, message: "Admin API is running!" });
});

// SEED SUPER ADMIN
router.post("/seed", async (req, res) => {
  try {
    const exists = await Admin.findOne({ email: "admin@example.com" });
    if (exists) return res.json({ message: "Already seeded" });

    const hash = await bcrypt.hash("admin123", 12);
    await Admin.create({
      name: "Super Admin",
      email: "admin@example.com",
      password: hash,
    });
    res.json({ success: true, message: "Super admin created" });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// REGISTER NEW ADMIN (PROTECTED)
router.post("/register", verifyToken, async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ success: false, message: "All fields required" });

    const exists = await Admin.findOne({ email });
    if (exists)
      return res.status(400).json({ success: false, message: "Email already taken" });

    const hash = await bcrypt.hash(password, 12);
    const admin = await Admin.create({ name, email, password: hash });

    res.json({
      success: true,
      admin: { id: admin._id, name, email },
      message: "Admin created successfully",
    });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const admin = await Admin.findOne({ email });
    if (!admin) return res.json({ success: false, message: "Invalid credentials" });

    const match = await bcrypt.compare(password, admin.password);
    if (!match) return res.json({ success: false, message: "Invalid credentials" });

    const token = jwt.sign({ id: admin._id }, process.env.JWT_SECRET, { expiresIn: "2h" });

    res.json({
      success: true,
      token,
      admin: { id: admin._id, name: admin.name, email: admin.email },
    });
  } catch (e) {
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// GET ALL ADMINS (PROTECTED)
router.get("/all", verifyToken, async (req, res) => {
  try {
    const admins = await Admin.find().select("-password -otp -otpExpires");
    res.json({
      success: true,
      admins: admins.map(a => ({
        id: a._id,
        name: a.name,
        email: a.email,
      })),
    });
  } catch (e) {
    res.status(500).json({ success: false, message: "Failed to fetch admins" });
  }
});

// FORGOT PASSWORD → SEND OTP
router.post("/forgot", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: "Email required" });

    const admin = await Admin.findOne({ email });
    if (!admin) return res.json({ success: true, message: "If email exists, OTP sent." });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    admin.otp = otp;
    admin.otpExpires = Date.now() + 10 * 60 * 1000;
    await admin.save();

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: "OTP for Password Reset",
      html: `<h1>Your OTP: ${otp}</h1><p>Valid for 10 minutes.</p>`,
    });

    res.json({ success: true, message: "OTP sent to email" });
  } catch (e) {
    console.error("FORGOT PASSWORD ERROR:", e.message);
    res.status(500).json({ success: false, message: "Failed to send OTP" });
  }
});

// RESET PASSWORD
router.post("/reset", async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    const admin = await Admin.findOne({
      email,
      otp,
      otpExpires: { $gt: Date.now() },
    });

    if (!admin) return res.status(400).json({ success: false, message: "Invalid or expired OTP" });

    admin.password = await bcrypt.hash(newPassword, 12);
    admin.otp = undefined;
    admin.otpExpires = undefined;
    await admin.save();

    res.json({ success: true, message: "Password reset successfully" });
  } catch (e) {
    res.status(500).json({ success: false, message: "Reset failed" });
  }
});

export default router;