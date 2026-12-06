const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Address = require('../models/Address');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const pricing = require('../utils/pricing');

const NEXT = {
  Placed: ['Confirmed', 'Cancelled'],
  Confirmed: ['Shipped', 'Cancelled'],
  Shipped: ['Delivered'],
  Delivered: [],
  Cancelled: [],
};

const restoreStock = (order) =>
  Promise.all(order.items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity } })));

/* Checkout. paymentResult is the outcome picked on the clearly-labelled test payment screen. */
exports.createOrder = asyncHandler(async (req, res) => {
  const { addressId, paymentResult } = req.body;
  const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
  if (!cart || !cart.items.length) throw httpError(400, 'Your cart is empty.');
  const address = await Address.findOne({ _id: addressId, user: req.user._id });
  if (!address) throw httpError(400, 'Choose a delivery address.');

  // validate stock before taking payment
  for (const i of cart.items) {
    if (!i.product || i.product.status !== 'active') throw httpError(400, 'An item in your cart is no longer available.');
    if (i.product.stock < i.quantity) {
      throw httpError(400, `${i.product.name}: only ${i.product.stock} left in stock. Update your cart.`);
    }
  }
  if (paymentResult === 'failed') {
    throw httpError(402, 'Test payment failed. You were not charged and your cart is unchanged.');
  }

  // reserve stock atomically, roll back if any line fails
  const reserved = [];
  for (const i of cart.items) {
    const r = await Product.updateOne({ _id: i.product._id, stock: { $gte: i.quantity } }, { $inc: { stock: -i.quantity } });
    if (r.modifiedCount === 0) {
      await Promise.all(reserved.map((x) => Product.updateOne({ _id: x.product, }, { $inc: { stock: x.quantity } })));
      throw httpError(400, `${i.product.name} just sold out. Update your cart.`);
    }
    reserved.push({ product: i.product._id, quantity: i.quantity });
  }

  const items = cart.items.map((i) => ({
    product: i.product._id,
    name: i.product.name,
    image: i.product.images[0],
    price: i.product.price,
    quantity: i.quantity,
    variants: i.variants,
  }));
  const totals = pricing(items.reduce((s, i) => s + i.price * i.quantity, 0));
  const { fullName, phone, line1, line2, city, state, pincode } = address;
  const order = await Order.create({
    orderNumber: 'MG-' + Date.now().toString(36).toUpperCase(),
    user: req.user._id,
    items,
    addressSnapshot: { fullName, phone, line1, line2, city, state, pincode },
    ...totals,
    paymentStatus: 'Paid',
    orderStatus: 'Placed',
    statusHistory: [{ status: 'Placed' }],
  });
  cart.items = [];
  await cart.save();
  res.status(201).json({ order });
});

exports.myOrders = asyncHandler(async (req, res) => {
  res.json({ orders: await Order.find({ user: req.user._id }).sort({ createdAt: -1 }) });
});

exports.getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email');
  const isOwner = order && String(order.user._id) === String(req.user._id);
  if (!order || (!isOwner && req.user.role !== 'admin')) throw httpError(404, 'Order not found.');
  res.json({ order });
});

exports.cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw httpError(404, 'Order not found.');
  if (!['Placed', 'Confirmed'].includes(order.orderStatus)) {
    throw httpError(400, 'This order can no longer be cancelled.');
  }
  order.orderStatus = 'Cancelled';
  order.paymentStatus = 'Refunded';
  order.statusHistory.push({ status: 'Cancelled' });
  await order.save();
  await restoreStock(order);
  res.json({ order });
});

/* ---------- admin ---------- */
exports.adminList = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = 10;
  const query = {};
  if (status && NEXT[status]) query.orderStatus = status;
  if (search && search.trim()) query.orderNumber = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const total = await Order.countDocuments(query);
  const orders = await Order.find(query)
    .populate('user', 'name email')
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);
  res.json({ orders, page, pages: Math.max(Math.ceil(total / limit), 1), total });
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email');
  if (!order) throw httpError(404, 'Order not found.');
  const { status } = req.body;
  if (!NEXT[order.orderStatus].includes(status)) {
    throw httpError(400, `An order that is ${order.orderStatus.toLowerCase()} cannot be moved to ${status || 'that status'}.`);
  }
  order.orderStatus = status;
  order.statusHistory.push({ status });
  if (status === 'Cancelled') {
    order.paymentStatus = 'Refunded';
    await restoreStock(order);
  }
  await order.save();
  res.json({ order });
});

exports.stats = asyncHandler(async (req, res) => {
  const [totalOrders, revenue, products, customers, byStatus, recentOrders, lowStock] = await Promise.all([
    Order.countDocuments(),
    Order.aggregate([{ $match: { orderStatus: { $ne: 'Cancelled' } } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
    Product.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    Order.aggregate([{ $group: { _id: '$orderStatus', count: { $sum: 1 } } }]),
    Order.find().sort({ createdAt: -1 }).limit(5).populate('user', 'name'),
    Product.find({ stock: { $lte: 5 } }).select('name stock').sort({ stock: 1 }).limit(5),
  ]);
  const ordersByStatus = { Placed: 0, Confirmed: 0, Shipped: 0, Delivered: 0, Cancelled: 0 };
  byStatus.forEach((s) => (ordersByStatus[s._id] = s.count));
  res.json({ totalOrders, revenue: revenue[0] ? revenue[0].total : 0, products, customers, ordersByStatus, recentOrders, lowStock });
});

exports.NEXT = NEXT;
