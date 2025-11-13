import express from "express";
import Product from "../models/products.js";

const router = express.Router();

router.patch("/:id/reduce-stock", async (req, res) => {
  try {
    const { qty } = req.body;
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    if (product.stock < qty) return res.status(400).json({ message: "Not enough stock" });

    product.stock -= qty;
    await product.save();
    res.json({ message: "Stock reduced", product });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Add stock (restore)
router.patch("/:id/add-stock", async (req, res) => {
  try {
    const { qty } = req.body;
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { $inc: { stock: qty } },
      { new: true }
    );
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json({ message: "Stock restored", product });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET all
router.get("/", async (req, res) => {
  try {
    const products = await Product.find();
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST: Add or update
router.post("/", async (req, res) => {
  try {
    const { name, stock, price } = req.body;
    if (!name) return res.status(400).json({ message: "Name required" });

    let product = await Product.findOne({ name });
    if (product) {
      product.stock = stock ?? product.stock;
      product.price = price ?? product.price;
      await product.save();
      return res.json(product);
    }

    product = new Product({ name, stock, price });
    await product.save();
    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT: Update stock by ID
router.put("/:id", async (req, res) => {
  try {
    const { stock } = req.body;
    if (stock === undefined) {
      return res.status(400).json({ message: "Stock required" });
    }

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { stock },
      { new: true }
    );

    if (!product) return res.status(404).json({ message: "Product not found" });

    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE
router.delete("/:id", async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: "Not found" });
    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;