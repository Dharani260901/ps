import express from "express";
import Product from "../models/Product.js";
import { protect } from "../middleware/authMiddleware.js";
import { adminOnly } from "../middleware/adminMiddleware.js";

const router = express.Router();

/* ================= ADD PRODUCT ================= */
router.post("/", protect, adminOnly, async (req, res) => {
  try {
    const {
      name,
      price,
      category,
      image,
      description,
      variants,
    } = req.body;

    // ✅ DEFAULT VARIANTS (IMPORTANT)
    const defaultVariants = [
      { size: "S", stock: 0 },
      { size: "M", stock: 0 },
      { size: "L", stock: 0 },
    ];

    

    const finalVariants =
      variants && variants.length > 0
        ? variants
        : defaultVariants;

    const totalStock = finalVariants.reduce(
      (sum, v) => sum + Number(v.stock || 0),
      0
    );

    const product = await Product.create({
      name,
      price,
      category,
      image,
      description,
      variants: finalVariants,
      totalStock,
    });

    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ message: "Failed to create product" });
  }
});


/* ================= UPDATE PRODUCT ================= */
router.put("/:id", protect, adminOnly, async (req, res) => {
  try {
    const {
      name,
      price,
      category,
      image,
      description,
      variants,
    } = req.body;

    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // ✅ USE EXISTING OR NEW VARIANTS
    const finalVariants =
      variants && variants.length > 0
        ? variants
        : product.variants;

    const totalStock = finalVariants.reduce(
      (sum, v) => sum + Number(v.stock || 0),
      0
    );

    product.name = name;
    product.price = price;
    product.category = category;
    product.image = image;
    product.description = description;
    product.variants = finalVariants;
    product.totalStock = totalStock;

    const updatedProduct = await product.save();

    res.json(updatedProduct);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Update failed" });
  }
});
   


/* ================= DELETE ================= */
router.delete("/:id", protect, adminOnly, async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.json({ message: "Product removed" });
});

export default router;