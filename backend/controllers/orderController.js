import Order from "../models/Order.js";
import Notification from "../models/Notification.js";
import Counter from "../models/Counter.js";
import Product from "../models/Product.js"; // ✅ ADD THIS
import { sendEmail } from "../utils/sendEmail.js";

// 📧 Email templates
import { orderPlacedTemplate } from "../emails/orderPlaced.js";
import { orderShippedTemplate } from "../emails/orderShipped.js";
import { orderDeliveredTemplate } from "../emails/orderDelivered.js";
import { orderCancelledTemplate } from "../emails/orderCancelled.js";

// 📦 ETA logic
import { calculateETA } from "../utils/calculateETA.js";

/* =====================================================
   ORDER NUMBER GENERATOR
===================================================== */
const getNextOrderNumber = async () => {
  const counter = await Counter.findOneAndUpdate(
    { name: "order" },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return counter.seq;
};

/* =====================================================
   GET USER ORDERS
===================================================== */
export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort("-createdAt");
    res.json(orders);
  } catch {
    res.status(500).json({ message: "Failed to fetch orders" });
  }
};

/* =====================================================
   GET ORDER BY ID
===================================================== */
export const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate(
      "user",
      "name email"
    );

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (
      order.user._id.toString() !== req.user._id.toString() &&
      !req.user.isAdmin
    ) {
      return res.status(403).json({ message: "Not authorized" });
    }

    res.json(order);
  } catch {
    res.status(500).json({ message: "Server error fetching order details" });
  }
};

/* =====================================================
   CREATE ORDER (USER)
===================================================== */


export const createOrder = async (req, res) => {
  try {
    const {
      items,
      total,
      paymentMethod,
      transactionId,
      shippingAddress,
    } = req.body;

    /* ================= STOCK VALIDATION ================= */
    for (const item of items) {
      const product = await Product.findById(item.productId); // ✅ FIXED

      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      // fallback for old products
      if (!product.variants || product.variants.length === 0) {
        continue;
      }

      // ✅ Only require size if product has variants
if (product.variants && product.variants.length > 0) {
  if (!item.size) {
    return res.status(400).json({
      message: `Size is required for ${product.name}`,
    });
  }
}

      const variant = product.variants.find(
        (v) => v.size === item.size
      );

      if (!variant) {
        return res.status(400).json({
          message: `Invalid size for ${product.name}`,
        });
      }

      if (variant.stock < item.qty) {
        return res.status(400).json({
          message: `Out of stock for ${product.name} (${item.size})`,
        });
      }
    }

    /* ================= STOCK DEDUCTION ================= */
    for (const item of items) {
      const product = await Product.findById(item.productId); // ✅ FIXED

      if (!product.variants || product.variants.length === 0) continue;

      const variant = product.variants.find(
        (v) => v.size === item.size
      );

      variant.stock -= item.qty;
      product.totalStock -= item.qty;

      await product.save();
    }

    /* ================= PAYMENT ================= */
    const paymentStatus =
      paymentMethod === "ONLINE" ? "paid" : "pending";

    /* ================= ETA ================= */
    const { etaDate, etaDays } = calculateETA(paymentMethod);

    /* ================= ORDER ID ================= */
    const orderNumber = await getNextOrderNumber();
    const displayOrderId = `ORD${orderNumber}`;

    /* ================= CREATE ORDER ================= */
const order = await Order.create({
  user: req.user._id,

  // ✅ FIXED ITEMS
  items: items.map(item => ({
    productId: item.productId,
    name: item.name,
    price: item.price,
    qty: item.qty,
    image: item.image,
    size: item.size || null,
  })),

  total,
  paymentMethod,
  paymentStatus,
  transactionId,
  shippingAddress,
  displayOrderId,

  status: "placed",
  statusHistory: [
    { status: "placed", date: new Date() },
  ],

  estimatedDeliveryDays: etaDays,
  estimatedDeliveryDate: etaDate,
});

    /* ================= NOTIFICATION ================= */
    await Notification.create({
      type: "order",
      message: `Order #${order.displayOrderId} placed`,
      orderId: order._id,
    });

    /* ================= EMAIL ================= */
    sendEmail({
      to: req.user.email,
      subject:
        paymentMethod === "COD"
          ? "Order placed – Pay on delivery"
          : "Payment successful – Order confirmed",
      html: orderPlacedTemplate(order, req.user),
    }).catch(() => {});

    res.status(201).json(order);

  } catch (error) {
    console.error("ORDER ERROR:", error);
    res.status(500).json({
      message: "Order creation failed",
      error: error.message,
    });
  }
};

/* =====================================================
   UPDATE ORDER STATUS (ADMIN)
===================================================== */
export const updateOrderStatus = async (req, res) => {
  try {
    const status = req.body.status.toLowerCase();
    const order = await Order.findById(req.params.id).populate("user");

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    const previousStatus = order.status;

    if (previousStatus === status) {
      return res.json(order); // no change
    }

    order.status = status;
    order.statusHistory.push({ status, date: new Date() });

    if (status === "delivered" && order.paymentMethod === "COD") {
      order.paymentStatus = "paid";
      order.deliveredAt = new Date();
    }

    await order.save();

    /* 🔔 ADMIN NOTIFICATION (ONLY ONCE) */
    await Notification.create({
      type: "order",
      message: `Order #${order.displayOrderId} ${status}`,
      orderId: order._id,
    });

    /* 📧 EMAIL BASED ON STATUS */
    if (status === "shipped") {
      sendEmail({
        to: order.user.email,
        subject: "Your order has been shipped 🚚",
        html: orderShippedTemplate(order, order.user),
      }).catch(() => {});
    }

    if (status === "delivered") {
      sendEmail({
        to: order.user.email,
        subject:
          order.paymentMethod === "COD"
            ? "Order delivered & payment received 🎉"
            : "Your order has been delivered 🎉",
        html: orderDeliveredTemplate(order, order.user),
      }).catch(() => {});
    }

    if (status === "cancelled") {
      sendEmail({
        to: order.user.email,
        subject: "Your order has been cancelled",
        html: orderCancelledTemplate(order, order.user),
      }).catch(() => {});
    }

    res.json(order);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to update order status" });
  }
};
