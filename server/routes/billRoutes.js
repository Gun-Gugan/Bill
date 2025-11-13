import express from "express";
import Bill from "../models/Bill.js";
import Product from "../models/products.js";

const router = express.Router();

// Save new bill
router.post("/", async (req, res) => {
  try {
    const { items, total } = req.body;
    const bill = new Bill({ items, total });
    await bill.save();
    res.status(201).json({ message: "Bill saved", bill });
  } catch (err) {
    res.status(500).json({ message: "Failed to save bill" });
  }
});

// GET all bills
router.get("/", async (req, res) => {
  try {
    const bills = await Bill.find().sort({ createdAt: -1 });
    res.json(bills);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch bills" });
  }
});

// UPDATE bill (EDIT)
router.put("/:id", async (req, res) => {
  try {
    const { items, total } = req.body;
    const bill = await Bill.findByIdAndUpdate(
      req.params.id,
      { items, total, updatedAt: Date.now() },
      { new: true }
    );
    if (!bill) return res.status(404).json({ message: "Bill not found" });
    res.json({ message: "Bill updated", bill });
  } catch (err) {
    res.status(500).json({ message: "Failed to update bill" });
  }
});

// DELETE bill
router.delete("/:id", async (req, res) => {
  try {
    const bill = await Bill.findByIdAndDelete(req.params.id);
    if (!bill) return res.status(404).json({ message: "Bill not found" });
    res.json({ message: "Bill deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete bill" });
  }
});

export default router;