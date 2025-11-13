// server/index.js
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();

// CORS + JSON
app.use(cors({
  origin: "http://localhost:5173",
  credentials: true,
}));
app.use(express.json());

// CONNECT DB FIRST
await mongoose.connect(process.env.MONGO_URI);
console.log("MongoDB Connected");

import productRoutes from "./routes/productRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import billRoutes from "./routes/billRoutes.js";

app.use("/api/products", productRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/bills", billRoutes);

// ROOT HEALTH CHECK
app.get("/", (req, res) => {
  res.json({ message: "Billing API is live!" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server: http://localhost:${PORT}`);
});