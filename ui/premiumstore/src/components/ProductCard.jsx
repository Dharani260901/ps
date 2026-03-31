import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";

export default function ProductCard({ product }) {
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const outOfStock = product.totalStock === 0;

  return (
    <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition p-4">

      {/* IMAGE */}
      <img
        src={product.image}
        alt={product.name}
        className="rounded-lg h-64 w-full object-cover cursor-pointer"
        onClick={() => navigate(`/product/${product._id}`)}
      />

      {/* CATEGORY */}
      <p className="text-xs text-gray-400 mt-3">{product.category}</p>

      {/* TITLE */}
      <h3
        className="font-semibold text-sm mt-1 cursor-pointer hover:text-orange-500"
        onClick={() => navigate(`/product/${product._id}`)}
      >
        {product.name}
      </h3>

      {/* PRICE + CTA */}
      <div className="flex items-center justify-between mt-3">
        <span className="font-bold">₹{product.price}</span>

        <button
          onClick={() => !outOfStock && addToCart(product)}
          disabled={outOfStock}
          className={`text-xs px-4 py-2 rounded-full transition-colors ${
            outOfStock
              ? "bg-gray-200 text-gray-400 cursor-not-allowed"
              : "bg-orange-500 hover:bg-orange-600 text-white"
          }`}
        >
          Add to Cart
        </button>
      </div>

      {/* OUT OF STOCK — outside the flex row so it sits below */}
      {outOfStock && (
        <p className="text-red-500 text-xs mt-2">Out of Stock</p>
      )}

    </div>
  );
}