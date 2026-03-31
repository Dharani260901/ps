import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import axios from "axios";
import { useCart } from "../../context/CartContext.jsx";
import { useAuth } from "../../context/AuthContext";

const API = "http://localhost:5000/api/products";

/* ================= SIZE SORT HELPER ================= */
const sortSizes = (variants) => {
  const sizeOrder = ["XS", "S", "M", "L", "XL", "XXL"];

  return [...variants].sort((a, b) => {
    const aIndex = sizeOrder.indexOf(a.size.toUpperCase());
    const bIndex = sizeOrder.indexOf(b.size.toUpperCase());

    if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
    if (!isNaN(a.size) && !isNaN(b.size)) return Number(a.size) - Number(b.size);
    return 0;
  });
};

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, setBuyNowItem } = useCart();
  const { user } = useAuth();

  const [product, setProduct] = useState(null);
  const [qty, setQty] = useState(1);
  const [addedToCart, setAddedToCart] = useState(false);
  const [selectedSize, setSelectedSize] = useState(null);

  /* 🔁 LOAD PRODUCT */
  useEffect(() => {
    axios
      .get(`${API}/${id}`)
      .then((res) => setProduct(res.data))
      .catch(() => navigate("/products"));
  }, [id, navigate]);

  /* 🔁 AUTO-SELECT FIRST AVAILABLE SIZE */
  useEffect(() => {
    if (product?.variants?.length > 0) {
      const sorted = sortSizes(product.variants);
      const firstAvailable = sorted.find((v) => v.stock > 0);
      if (firstAvailable) {
        setSelectedSize(firstAvailable.size);
      }
    }
  }, [product]);

  if (!product) {
    return (
      <div className="bg-white min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-2 border-slate-200 border-t-amber-700 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-sm text-gray-500">Loading product...</p>
        </div>
      </div>
    );
  }

  // ✅ Moved AFTER null check
  const isAccessory = product.category === "accessories";

  const hasValidSizes =
    Array.isArray(product?.variants) &&
    product.variants.length > 0 &&
    product.variants.some((v) => v.size !== "0");

  const totalStock = isAccessory
    ? product.totalStock || 0
    : product.variants?.find((v) => v.size === selectedSize)?.stock || 0;

  const isOutOfStock = totalStock === 0;

  /* ================= ADD TO CART ================= */
  const handleAddToCart = () => {
    if (!isAccessory && hasValidSizes && !selectedSize) {
      alert("Please select a size");
      return;
    }

    if (isOutOfStock) {
      alert("Product is out of stock");
      return;
    }

    for (let i = 0; i < qty; i++) {
      addToCart(product, selectedSize);
    }

    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2000);
  };

  /* ================= BUY NOW ================= */
  const handleBuyNow = () => {
    if (!isAccessory && hasValidSizes && !selectedSize) {
      alert("Please select a size");
      return;
    }

    if (isOutOfStock) {
      alert("Product is out of stock");
      return;
    }

    if (!user?.token) {
      navigate("/login", {
        state: {
          from: `/product/${id}`,
          buyNow: true,
        },
      });
      return;
    }

    const item = {
      productId: product._id,
      name: product.name,
      price: product.price,
      qty: qty,
      image: product.image,
      size: selectedSize,
    };

    console.log("BUY NOW ITEM:", item);
    setBuyNowItem(item);
    navigate("/checkout?mode=buynow");
  };

  return (
    <div className="bg-white min-h-screen">
      <section className="max-w-7xl mx-auto px-6 py-16">

        {/* Breadcrumb */}
        <nav className="text-xs tracking-wider uppercase text-gray-400 mb-12">
          <span
            className="hover:text-gray-600 cursor-pointer"
            onClick={() => navigate("/")}
          >
            Home
          </span>
          <span className="mx-2">/</span>
          <span
            className="hover:text-gray-600 cursor-pointer"
            onClick={() => navigate("/products")}
          >
            {product.category}
          </span>
          <span className="mx-2">/</span>
          <span className="text-gray-800">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">

          {/* Product Image */}
          <div className="bg-slate-50 border border-slate-100 p-8">
            <img
              src={product.image}
              alt={product.name}
              className="w-full h-[600px] object-contain"
            />
          </div>

          {/* Product Info */}
          <div className="flex flex-col">

            {/* 1. Category Tag */}
            <div className="mb-4">
              <span className="inline-block text-xs tracking-[0.2em] uppercase text-gray-400 bg-slate-50 px-3 py-1.5 border border-slate-100">
                {product.category}
              </span>
            </div>

            {/* 2. Product Name */}
            <h1 className="text-4xl font-light tracking-tight mb-6 leading-tight">
              {product.name}
            </h1>

            {/* 3. Price */}
            <div className="mb-8">
              <p className="text-3xl font-light tracking-wide">
                ₹{product.price}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Inclusive of all taxes
              </p>
            </div>

            {/* 4. Size Selector */}
            {!isAccessory && hasValidSizes ? (
              <div className="mb-8">
                <label className="block text-xs tracking-wider uppercase text-gray-600 mb-3">
                  Select Size
                </label>

                <div className="flex gap-3 flex-wrap">
                  {sortSizes(product.variants).map((v) => {
                    let stockText = "";
                    let stockColor = "";

                    if (v.stock === 0) {
                      stockText = "Out of stock";
                      stockColor = "text-red-500";
                    } else if (v.stock <= 3) {
                      stockText = `Only ${v.stock} left`;
                      stockColor = "text-orange-500";
                    } else {
                      stockText = "In stock";
                      stockColor = "text-green-600";
                    }

                    return (
                      <div key={v.size} className="flex flex-col items-center">
                        <button
                          disabled={v.stock === 0}
                          onClick={() => setSelectedSize(v.size)}
                          className={`w-12 h-12 border text-sm transition-colors duration-200 ${
                            selectedSize === v.size
                              ? "bg-black text-white border-black"
                              : "bg-white text-gray-700 border-slate-200 hover:border-slate-400"
                          } ${v.stock === 0 ? "opacity-40 cursor-not-allowed" : ""}`}
                        >
                          {v.size}
                        </button>
                        <span className={`text-[10px] mt-1 ${stockColor}`}>
                          {stockText}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* ✅ Stock status for selected size */}
                {selectedSize && (
                  <p className={`text-xs mt-2 ${isOutOfStock ? "text-red-500" : "text-green-600"}`}>
                    {isOutOfStock ? "Out of stock" : `${totalStock} available`}
                  </p>
                )}
              </div>
            ) : isAccessory ? null : (
              <p className="text-red-500 text-sm mb-8">Sizes not available</p>
            )}

            {/* 5. Quantity Selector */}
            <div className="mb-8">
              <label className="block text-xs tracking-wider uppercase text-gray-600 mb-3">
                Quantity
              </label>
              <div className="flex items-center border border-slate-200 w-fit">
                {/* ✅ Decrement button — fixed: was incorrectly incrementing */}
                <button
                  onClick={() => qty > 1 && setQty(qty - 1)}
                  disabled={qty <= 1}
                  className="w-12 h-12 flex items-center justify-center hover:bg-slate-50 transition-colors text-gray-600 disabled:opacity-30"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4"/>
                  </svg>
                </button>

                <span className="w-16 text-center text-sm border-x border-slate-200">
                  {qty}
                </span>

                {/* ✅ Increment button — capped at totalStock */}
                <button
                  onClick={() => qty < totalStock && setQty(qty + 1)}
                  disabled={qty >= totalStock}
                  className="w-12 h-12 flex items-center justify-center hover:bg-slate-50 transition-colors text-gray-600 disabled:opacity-30"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/>
                  </svg>
                </button>
              </div>
            </div>

            {/* 6. Add to Cart Button */}
            <button
              disabled={(!isAccessory && hasValidSizes && !selectedSize) || isOutOfStock}
              onClick={handleAddToCart}
              className={`w-full py-4 text-sm tracking-wide transition-all duration-300 mb-4 ${
                addedToCart
                  ? "bg-green-600 text-white"
                  : "bg-amber-700 hover:bg-amber-800 text-white"
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {addedToCart ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7"/>
                  </svg>
                  Added to Cart
                </span>
              ) : isOutOfStock ? "Out of Stock" : (
                "Add to Cart"
              )}
            </button>

            {/* 7. Buy Now Button */}
            <button
              onClick={handleBuyNow}
              disabled={(!isAccessory && hasValidSizes && !selectedSize) || isOutOfStock}
              className="w-full py-4 text-sm tracking-wide bg-slate-900 hover:bg-slate-800 text-white transition-colors duration-300 mb-4 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isOutOfStock ? "Out of Stock" : "Buy Now"}
            </button>

            {/* 8. View Cart Button */}
            <button
              onClick={() => navigate("/cart")}
              className="w-full border border-slate-200 hover:border-slate-300 bg-white text-gray-700 py-4 text-sm tracking-wide transition-colors duration-300 mb-8"
            >
              View Cart
            </button>

            {/* 9. Product Features */}
            <div className="border-t border-slate-100 pt-8 space-y-4">
              <h3 className="text-xs tracking-[0.2em] uppercase text-gray-600 mb-6">
                Product Features
              </h3>

              <div className="grid grid-cols-1 gap-4">
                <Feature
                  icon={
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"/>
                    </svg>
                  }
                  title="Complimentary Shipping"
                  desc="Free delivery on orders above ₹999"
                />
                <Feature
                  icon={
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                    </svg>
                  }
                  title="Easy Returns"
                  desc="30-day hassle-free return policy"
                />
                <Feature
                  icon={
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
                    </svg>
                  }
                  title="Secure Checkout"
                  desc="100% secure payment processing"
                />
                <Feature
                  icon={
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z"/>
                    </svg>
                  }
                  title="Fast Delivery"
                  desc="Express shipping available"
                />
              </div>
            </div>

            {/* 10. Trust Badge */}
            <div className="mt-8 pt-6 border-t border-slate-100">
              <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"/>
                </svg>
                <span>Authentic products guaranteed</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ================= FEATURE COMPONENT ================= */
function Feature({ icon, title, desc }) {
  return (
    <div className="flex items-start gap-4">
      <div className="flex-shrink-0 w-10 h-10 bg-slate-50 border border-slate-100 rounded-full flex items-center justify-center text-amber-700">
        {icon}
      </div>
      <div>
        <h4 className="text-sm font-medium tracking-wide mb-0.5">{title}</h4>
        <p className="text-xs text-gray-500 leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}