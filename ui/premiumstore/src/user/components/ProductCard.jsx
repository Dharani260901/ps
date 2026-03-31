import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { useCart } from "../../context/CartContext.jsx";
import { useAuth } from "../../context/AuthContext";

export default function ProductCard({ product }) {
  const navigate = useNavigate();
  const { addToCart, setBuyNowItem } = useCart();
  const { user } = useAuth();

  const [isAdded, setIsAdded] = useState(false);
  const [selectedSize, setSelectedSize] = useState(null);

  const productId = product?._id || product?.id;
  const outOfStock = product.totalStock === 0;
  const variants = product?.variants || [];

  /* ================= PRODUCT PAGE ================= */
  const goToProduct = () => {
    if (!productId) return;
    navigate(`/product/${productId}`);
  };

  /* ================= ADD TO CART ================= */
  const handleAddToCart = (e) => {
    e.stopPropagation();

    if (!user?.token) {
      navigate("/login", { state: { from: "/products" } });
      return;
    }

    if (outOfStock) return;

    if (variants.length > 0 && !selectedSize) {
      alert("Please select a size");
      return;
    }

    addToCart(product, variants.length > 0 ? selectedSize : null);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1500);
  };

  /* ================= BUY NOW ================= */
  const handleBuyNow = (e) => {
    e.stopPropagation();

    if (variants.length > 0 && !selectedSize) {
      alert("Please select a size");
      return;
    }

    const buyNowData = {
      productId: productId,
      name: product.name,
      price: product.price,
      qty: 1,
      image: product.image,
      size: variants.length > 0 ? selectedSize : null,
    };

    localStorage.setItem("buyNowItem", JSON.stringify(buyNowData));

    if (!user?.token) {
      navigate("/login", {
        state: {
          from: "/products",
          buyNow: true,
          product: buyNowData,
        },
      });
      return;
    }

    setBuyNowItem(buyNowData);
    navigate("/checkout?mode=buynow");
  };

  return (
    <div className="group bg-white border border-slate-100 hover:border-slate-200 transition-all duration-300">

      {/* IMAGE */}
      <div
        className="relative overflow-hidden bg-slate-50 cursor-pointer"
        onClick={goToProduct}
      >
        <img
          src={product.image}
          alt={product.name}
          className="h-80 w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />

        {/* QUICK VIEW */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300 flex items-center justify-center">
          <button
            onClick={(e) => {
              e.stopPropagation();
              goToProduct();
            }}
            className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-white text-gray-900 px-6 py-2 text-sm tracking-wide"
          >
            Quick View
          </button>
        </div>
      </div>

      {/* PRODUCT INFO */}
      <div className="p-6">

        {/* Category */}
        <p className="text-xs tracking-[0.2em] uppercase text-gray-400 mb-2">
          {product.category}
        </p>

        {/* Name */}
        <h3
          onClick={goToProduct}
          className="font-light text-lg tracking-wide mb-3 cursor-pointer hover:text-amber-700 transition-colors line-clamp-2 min-h-[3.5rem]"
        >
          {product.name}
        </h3>

        {/* Price */}
        <p className="text-xl font-light tracking-wide mb-3">
          ₹{product.price}
        </p>

        {/* STOCK INDICATOR */}
        <div className="flex items-center gap-2 mb-4">
          <span
            className={`w-2 h-2 rounded-full ${
              outOfStock ? "bg-red-500" : "bg-green-500"
            }`}
          />
          <span
            className={`text-xs ${
              outOfStock ? "text-red-500" : "text-green-600"
            }`}
          >
            {outOfStock ? "Out of Stock" : "In Stock"}
          </span>
        </div>

        {/* SIZE SELECTOR — only if product has variants */}
        {variants.length > 0 && (
          <div className="mb-5">
            <label className="block text-xs tracking-wider uppercase text-gray-600 mb-2">
              Select Size
            </label>
            <div className="flex gap-2 flex-wrap">
              {variants.map((v, i) => {
                const isOutOfStock = v.stock === 0;
                const isSelected = selectedSize === v.size;

                return (
                  <button
                    key={i}
                    disabled={isOutOfStock}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedSize(v.size);
                    }}
                    className={`px-4 py-2 border text-sm transition-colors duration-200 ${
                      isSelected
                        ? "bg-black text-white border-black"
                        : "bg-white text-black border-gray-300 hover:border-black"
                    } ${
                      isOutOfStock
                        ? "opacity-40 cursor-not-allowed line-through"
                        : ""
                    }`}
                  >
                    {v.size}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ACTION BUTTONS */}
        <div className="flex gap-3">

          {/* ADD TO CART */}
          <button
            onClick={handleAddToCart}
            disabled={outOfStock}
            className={`flex-1 py-3 text-sm tracking-wide transition-all duration-300 ${
              outOfStock
                ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                : isAdded
                ? "bg-green-600 text-white"
                : "bg-slate-900 hover:bg-slate-800 text-white"
            }`}
          >
            {outOfStock ? "Out of Stock" : isAdded ? "Added" : "Add to Cart"}
          </button>

          {/* BUY NOW */}
          <button
            onClick={handleBuyNow}
            disabled={outOfStock}
            className={`flex-1 py-3 text-sm tracking-wide transition-colors ${
              outOfStock
                ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                : "bg-amber-700 hover:bg-amber-800 text-white"
            }`}
          >
            Buy Now
          </button>

        </div>
      </div>
    </div>
  );
}