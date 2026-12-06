const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Wishlist = require('../models/Wishlist');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const pricing = require('../utils/pricing');

const variantKey = (v) => v.map((x) => `${x.name}:${x.value}`).sort().join('|');

const formatCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId }).populate('items.product', 'name price images stock status');
  const items = ((cart && cart.items) || [])
    .filter((i) => i.product && i.product.status === 'active')
    .map((i) => ({
      _id: i._id,
      product: {
        _id: i.product._id,
        name: i.product.name,
        price: i.product.price,
        image: i.product.images[0],
        stock: i.product.stock,
      },
      quantity: i.quantity,
      variants: i.variants,
      lineTotal: i.product.price * i.quantity,
    }));
  const itemsTotal = items.reduce((s, i) => s + i.lineTotal, 0);
  return { items, count: items.reduce((s, i) => s + i.quantity, 0), ...pricing(itemsTotal) };
};
exports.formatCart = formatCart;

exports.getCart = asyncHandler(async (req, res) => res.json(await formatCart(req.user._id)));

exports.addToCart = asyncHandler(async (req, res) => {
  const { productId, variants = [] } = req.body;
  const quantity = Number(req.body.quantity || 1);
  const product = await Product.findById(productId);
  if (!product || product.status !== 'active') throw httpError(404, 'Product not found.');
  if (!Number.isInteger(quantity) || quantity < 1) throw httpError(400, 'Quantity must be at least 1.');
  if (product.stock < 1) throw httpError(400, 'This product is out of stock.');

  const chosen = [];
  for (const def of product.variants) {
    const pick = variants.find((v) => v.name === def.name);
    if (!pick || !def.options.includes(pick.value)) {
      throw httpError(400, `Please select a ${def.name.toLowerCase()}.`);
    }
    chosen.push({ name: def.name, value: pick.value });
  }
  const key = variantKey(chosen);

  const cart = (await Cart.findOne({ user: req.user._id })) || new Cart({ user: req.user._id, items: [] });
  const existing = cart.items.find((i) => i.variantKey === key && String(i.product) === String(product._id));
  const newQty = (existing ? existing.quantity : 0) + quantity;
  if (newQty > product.stock) throw httpError(400, `Only ${product.stock} in stock.`);
  if (existing) existing.quantity = newQty;
  else cart.items.push({ product: product._id, quantity, variants: chosen, variantKey: key });
  await cart.save();
  res.status(201).json(await formatCart(req.user._id));
});

exports.updateItem = asyncHandler(async (req, res) => {
  const quantity = Number(req.body.quantity);
  if (!Number.isInteger(quantity) || quantity < 1) throw httpError(400, 'Quantity must be at least 1.');
  const cart = await Cart.findOne({ user: req.user._id });
  const item = cart && cart.items.id(req.params.itemId);
  if (!item) throw httpError(404, 'Cart item not found.');
  const product = await Product.findById(item.product);
  if (!product || quantity > product.stock) throw httpError(400, `Only ${product ? product.stock : 0} in stock.`);
  item.quantity = quantity;
  await cart.save();
  res.json(await formatCart(req.user._id));
});

exports.removeItem = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (cart) {
    cart.items.pull({ _id: req.params.itemId });
    await cart.save();
  }
  res.json(await formatCart(req.user._id));
});

/* ---------- wishlist ---------- */
const formatWishlist = async (userId) => {
  const wl = await Wishlist.findOne({ user: userId }).populate({
    path: 'products',
    populate: { path: 'category', select: 'name slug' },
  });
  return { products: ((wl && wl.products) || []).filter((p) => p && p.status === 'active') };
};

exports.getWishlist = asyncHandler(async (req, res) => res.json(await formatWishlist(req.user._id)));

exports.addWishlist = asyncHandler(async (req, res) => {
  if (!(await Product.exists({ _id: req.params.productId, status: 'active' }))) {
    throw httpError(404, 'Product not found.');
  }
  await Wishlist.findOneAndUpdate(
    { user: req.user._id },
    { $addToSet: { products: req.params.productId } },
    { upsert: true }
  );
  res.status(201).json(await formatWishlist(req.user._id));
});

exports.removeWishlist = asyncHandler(async (req, res) => {
  await Wishlist.updateOne({ user: req.user._id }, { $pull: { products: req.params.productId } });
  res.json(await formatWishlist(req.user._id));
});
