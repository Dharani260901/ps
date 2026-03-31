import Product from "../models/Product.js";

/* ================= GET PRODUCTS (FILTER + SEARCH) ================= */
export const getProducts = async (req, res) => {
  try {
    const { category, search } = req.query;

    let query = {};

    /* 🔍 CATEGORY FILTER */
    if (category && category !== "all") {
      query.category = category.toLowerCase();
    }

    /* 🔎 SEARCH FILTER */
    if (search) {
      query.name = { $regex: search, $options: "i" }; // case-insensitive
    }

    const products = await Product.find(query);

    /* ✅ CLEAN DATA (IMPORTANT FIX) */
    const cleanedProducts = products.map((p) => {
      const obj = p.toObject();

      if (obj.category === "accessories") {
        obj.variants = [];
      }

      return obj;
    });

    res.json(cleanedProducts);
  } catch (error) {
    console.error("GET PRODUCTS ERROR:", error);
    res.status(500).json({ message: "Failed to fetch products" });
  }
};

/* ================= GET PRODUCT BY ID ================= */
export const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const obj = product.toObject();

    // 🔥 FIX: Accessories should not have variants
    if (obj.category === "accessories") {
      obj.variants = [];
    }

    res.json(obj);
  } catch (error) {
    console.error("GET PRODUCT ERROR:", error);

    // 🔥 Handle invalid ObjectId
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    res.status(500).json({ message: "Server error" });
  }
};