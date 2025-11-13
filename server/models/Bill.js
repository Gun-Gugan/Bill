import mongoose from "mongoose";

const billSchema = new mongoose.Schema(
  {
    items: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
        name: String,
        price: Number,
        qty: Number,
        subtotal: Number,
      },
    ],
    total: Number,
  },
  { timestamps: true }
);

// EXPORT AS DEFAULT
export default mongoose.model("Bill", billSchema);