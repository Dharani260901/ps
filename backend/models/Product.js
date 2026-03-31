import mongoose from "mongoose";

/* ================= VARIANT SCHEMA ================= */
const variantSchema = new mongoose.Schema(
  {
    size: {
      type: String,
      required: true, // S, M, L or 7, 8, 9
    },
    stock: {
      type: Number,
      required: true,
      default: 0,
    },
  },
  { _id: false }
);

/* ================= PRODUCT SCHEMA ================= */
const productSchema = new mongoose.Schema(
  {
    name: String,
    price: Number,
    category: String,
    image: String,

    description: {
      type: String,
      default: "",
    },

    // ✅ NEW
    variants: {
      type: [variantSchema],
      default: [],
    },

    totalStock: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Product", productSchema);