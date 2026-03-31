import { useState, useEffect } from "react";
import axios from "axios";

const API = "http://localhost:5000/api";

const SIZE_PRESETS = {
  clothes: ["S", "M", "L", "XL"],
  shoes: ["6", "7", "8", "9"],
};

export default function AdminProductModal({
  isOpen,
  onClose,
  onProductAdded,
  token,
  editingProduct,
}) {
  const [formData, setFormData] = useState({
    name: "",
    price: "",
    image: "",
    description: "",
    category: "men",
    totalStock: 0,
  });

  const [variants, setVariants] = useState([{ size: "", stock: 0 }]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [imgError, setImgError] = useState(false);

  const isAccessory = formData.category === "accessories";
  const isShoes = formData.category === "shoes";
  const sizeType = isShoes ? "shoes" : "clothes";

  useEffect(() => {
    if (editingProduct) {
      setFormData({
        name: editingProduct.name || "",
        price: editingProduct.price || "",
        image: editingProduct.image || "",
        description: editingProduct.description || "",
        category: editingProduct.category || "men",
        totalStock: editingProduct.totalStock || 0,
      });
      setVariants(editingProduct.variants || []);
    }
  }, [editingProduct]);

  useEffect(() => {
    if (editingProduct) return; // ✅ Don't override when editing

    if (isAccessory) {
      setVariants([]);
      return;
    }

    const preset = SIZE_PRESETS[sizeType];
    setVariants(preset.map((size) => ({ size, stock: 0 })));
  }, [formData.category, editingProduct]);

  if (!isOpen) return null;

  /* ================= VALIDATION ================= */
  const validateVariants = () => {
    const hasAnySize = variants.some((v) => v.size && v.size.trim() !== "");
    if (!hasAnySize) return null;

    for (let v of variants) {
      if (!v.size.trim()) return "Size cannot be empty";
      if (v.stock < 0) return "Stock cannot be negative";
    }
    return null;
  };

  /* ================= SUBMIT ================= */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const variantError = validateVariants();
    if (variantError) {
      setError(variantError);
      setLoading(false);
      return;
    }

    try {
      // ✅ Payload built correctly inside handleSubmit — not floating outside
      const payload = {
        ...formData,
        price: Number(formData.price),
        variants: isAccessory
          ? []
          : variants.filter((v) => v.size && v.size.trim() !== ""),
        totalStock: isAccessory
          ? Number(formData.totalStock || 0)
          : variants.reduce((sum, v) => sum + Number(v.stock || 0), 0),
      };

      const url = editingProduct
        ? `${API}/admin/products/${editingProduct._id}`
        : `${API}/admin/products`;

      const method = editingProduct ? "put" : "post";

      const res = await axios[method](url, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      onProductAdded(res.data);
      onClose();

      // Reset form
      setFormData({
        name: "",
        price: "",
        image: "",
        description: "",
        category: "men",
        totalStock: 0,
      });
      setVariants([]);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save product");
    } finally {
      setLoading(false);
    }
  };

  /* ================= HELPERS ================= */
  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  const updateVariant = (index, field, value) => {
    const updated = [...variants];
    updated[index][field] = field === "stock" ? Number(value) : value;
    setVariants(updated);
  };

  const removeVariant = (index) => {
    if (variants.length === 1) return;
    setVariants(variants.filter((_, i) => i !== index));
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={handleBackdropClick}
    >
      <div className="bg-white w-full max-w-2xl shadow-2xl my-8 animate-fadeIn max-h-[90vh] overflow-y-auto">

        {/* Header */}
        <div className="flex justify-between items-center px-8 py-6 border-b border-slate-100">
          <div>
            {/* ✅ Added missing text styling */}
            <h2 className="text-lg font-medium tracking-tight text-gray-900">
              {editingProduct ? "Edit Product" : "Add New Product"}
            </h2>
            <p className="text-xs text-gray-500 mt-1">Fill in the product details below</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center hover:bg-slate-100 text-gray-400 hover:text-gray-600 transition-colors rounded"
            aria-label="Close modal"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-8">

          {/* Error Message */}
          {error && (
            <div className="mb-6 flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" />
              </svg>
              <span className="text-sm">{error}</span>
              <button
                type="button"
                onClick={() => setError("")}
                className="ml-auto text-red-500 hover:text-red-700"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" />
                </svg>
              </button>
            </div>
          )}

          <div className="space-y-6">

            {/* 1. Product Name */}
            <div>
              <label className="block text-xs tracking-wider uppercase text-gray-600 mb-2">
                Product Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                placeholder="Enter product name"
                className="w-full px-4 py-3 bg-white border border-slate-200 focus:border-amber-700 focus:outline-none transition-colors text-sm"
                value={formData.name}
                required
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            {/* 2. Price and Category Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Price */}
              <div>
                <label className="block text-xs tracking-wider uppercase text-gray-600 mb-2">
                  Price (₹) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  className="w-full px-4 py-3 bg-white border border-slate-200 focus:border-amber-700 focus:outline-none transition-colors text-sm"
                  value={formData.price}
                  required
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                />
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs tracking-wider uppercase text-gray-600 mb-2">
                  Category <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    className="w-full px-4 py-3 bg-white border border-slate-200 focus:border-amber-700 focus:outline-none transition-colors text-sm appearance-none cursor-pointer pr-10"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  >
                    <option value="men">Men's Collection</option>
                    <option value="women">Women's Collection</option>
                    <option value="girls">Girls' Collection</option>
                    <option value="boys">Boys' Collection</option>
                    <option value="shoes">Shoes</option>
                    <option value="accessories">Accessories</option>
                    <option value="sports">Sports Wear</option>
                    <option value="ethnic">Ethnic Wear</option>
                    <option value="winter">Winter Collection</option>
                    <option value="summer">Summer Collection</option>
                    <option value="new">New Arrivals</option>
                    <option value="trending">Trending</option>
                    <option value="sale">Sale</option>
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-gray-500">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* ✅ Total Stock — own row, only shown for accessories */}
            {isAccessory && (
              <div>
                <label className="block text-xs tracking-wider uppercase text-gray-600 mb-2">
                  Total Stock
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  className="w-full px-4 py-3 bg-white border border-slate-200 focus:border-amber-700 focus:outline-none transition-colors text-sm"
                  value={formData.totalStock || 0}
                  onChange={(e) =>
                    setFormData({ ...formData, totalStock: Number(e.target.value) })
                  }
                />
              </div>
            )}

            {/* 3. Sizes & Stock — only for non-accessories */}
            {!isAccessory && (
              <div>
                <label className="block text-xs tracking-wider uppercase text-gray-600 mb-3">
                  Sizes & Stock
                </label>

                <div className="space-y-2">
                  {/* Column headers */}
                  <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
                    <span className="text-xs text-gray-400 px-1">Size (e.g. M, XL, 42)</span>
                    <span className="text-xs text-gray-400 px-1">Stock qty</span>
                    <span className="w-8" />
                  </div>

                  {variants.map((v, index) => (
                    <div key={index} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center">
                      <input
                        type="text"
                        placeholder="M / XL / 42"
                        className="w-full px-4 py-3 bg-white border border-slate-200 focus:border-amber-700 focus:outline-none transition-colors text-sm"
                        value={v.size}
                        onChange={(e) => updateVariant(index, "size", e.target.value)}
                      />
                      <input
                        type="number"
                        placeholder="0"
                        min="0"
                        className="w-full px-4 py-3 bg-white border border-slate-200 focus:border-amber-700 focus:outline-none transition-colors text-sm"
                        value={v.stock}
                        onChange={(e) => updateVariant(index, "stock", e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => removeVariant(index)}
                        disabled={variants.length === 1}
                        className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-red-500 transition-colors disabled:opacity-20 disabled:cursor-not-allowed"
                        aria-label="Remove variant"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setVariants([...variants, { size: "", stock: 0 }])}
                  className="mt-3 flex items-center gap-1.5 text-xs tracking-wider uppercase text-amber-700 hover:text-amber-800 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Add Size
                </button>
              </div>
            )}

            {/* 4. Image URL */}
            <div>
              <label className="block text-xs tracking-wider uppercase text-gray-600 mb-2">
                Image URL <span className="text-red-500">*</span>
              </label>
              <input
                type="url"
                placeholder="https://example.com/image.jpg"
                className="w-full px-4 py-3 bg-white border border-slate-200 focus:border-amber-700 focus:outline-none transition-colors text-sm"
                value={formData.image}
                required
                onChange={(e) => {
                  setFormData({ ...formData, image: e.target.value });
                  setImgError(false);
                }}
              />
              {formData.image && (
                <div className="mt-3 p-3 bg-slate-50 border border-slate-100">
                  <p className="text-xs text-gray-500 mb-2">Preview:</p>
                  {imgError ? (
                    <p className="text-xs text-red-500">Failed to load image</p>
                  ) : (
                    <img
                      src={formData.image}
                      alt="Preview"
                      className="h-32 w-auto object-cover border border-slate-200"
                      onError={() => setImgError(true)}
                    />
                  )}
                </div>
              )}
            </div>

            {/* 5. Description */}
            <div>
              <label className="block text-xs tracking-wider uppercase text-gray-600 mb-2">
                Description
              </label>
              <textarea
                placeholder="Enter product description (optional)"
                rows="4"
                className="w-full px-4 py-3 bg-white border border-slate-200 focus:border-amber-700 focus:outline-none transition-colors text-sm resize-none"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
              <p className="text-xs text-gray-400 mt-1">
                {formData.description.length} characters
              </p>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex gap-4 mt-8 pt-6 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 border border-slate-200 hover:border-slate-300 bg-white text-gray-700 py-3 text-sm tracking-wide transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`flex-1 py-3 text-sm tracking-wide transition-all duration-300 ${
                loading
                  ? "bg-amber-400 cursor-not-allowed"
                  : "bg-amber-700 hover:bg-amber-800"
              } text-white`}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  {editingProduct ? "Updating Product..." : "Adding Product..."}
                </span>
              ) : (
                editingProduct ? "Update Product" : "Add Product"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}