require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Category = require('./models/Category');
const Product = require('./models/Product');
const Cart = require('./models/Cart');
const Wishlist = require('./models/Wishlist');
const Order = require('./models/Order');
const Address = require('./models/Address');
const slugify = require('./utils/slugify');

const PALETTES = [['#ffe9d6', '#ffb88a'], ['#e3f2ff', '#8ec5ff'], ['#e8f7ea', '#9bd8a4'], ['#fdeaf4', '#f3a6cf'], ['#efeaff', '#b8a6f5'], ['#fff6d6', '#f5d56a'], ['#e2f6f5', '#86d4cf']];
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const uri = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

// Builds 3 illustrated product pictures as SVG data URIs, so images always load.
const makeImages = (emoji, name, n) => {
  const [bg, fg] = PALETTES[n % PALETTES.length];
  const font = 'font-family="Segoe UI Emoji, Apple Color Emoji, Noto Color Emoji, sans-serif"';
  const wrap = (inner) => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800"><rect width="800" height="800" fill="${bg}"/>${inner}</svg>`);
  const one = wrap(`<circle cx="400" cy="400" r="290" fill="${fg}" opacity=".35"/><text x="400" y="400" font-size="360" text-anchor="middle" dominant-baseline="central" ${font}>${emoji}</text>`);
  const grid = [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => `<text x="${190 + c * 210}" y="${190 + r * 210}" font-size="120" text-anchor="middle" dominant-baseline="central" ${font} opacity="${(r + c) % 2 ? 0.35 : 0.95}">${emoji}</text>`)).join('');
  const two = wrap(`<rect x="60" y="60" width="680" height="680" rx="48" fill="#fff" opacity=".7"/>${grid}`);
  const label = esc(name.length > 30 ? name.slice(0, 29) + '…' : name);
  const three = wrap(`<circle cx="400" cy="330" r="220" fill="${fg}" opacity=".45"/><text x="400" y="330" font-size="260" text-anchor="middle" dominant-baseline="central" ${font}>${emoji}</text><rect x="120" y="600" width="560" height="84" rx="42" fill="#fff"/><text x="400" y="642" font-size="34" font-weight="700" text-anchor="middle" dominant-baseline="central" font-family="Arial, sans-serif" fill="#2a1a5e">${label}</text>`);
  return [one, two, three];
};
const opt = (name, ...options) => ({ name, options });

const catalogue = {
  Kitchen: [
    ['Hand-thrown ceramic mug', 'A sturdy stoneware mug with a matte glaze. Holds 300 ml and is dishwasher safe.', 499, 40, '☕', [opt('Color', 'Sand', 'Moss', 'Charcoal')]],
    ['Cast iron skillet, 10 inch', 'Pre-seasoned skillet that goes from stove to oven to table. Gets better with every use.', 2499, 15, '🍳', []],
    ['Acacia wood serving board', 'A generous serving board with a juice groove, finished with food-safe oil.', 1299, 25, '🍽️', []],
    ['Glass storage jars, set of 3', 'Airtight bamboo-lid jars for pulses, tea and snacks. Clear glass so you can see what is left.', 899, 30, '🍯', []],
  ],
  'Home Decor': [
    ['Woven jute rug', 'Flat-woven natural jute rug that adds texture to living rooms and bedrooms.', 3499, 8, '🧶', [opt('Size', '3 x 5 ft', '5 x 7 ft')]],
    ['Ceramic table vase', 'A hand-finished vase with a soft ribbed surface. Water-tight and ready for stems.', 1199, 20, '🏺', [opt('Color', 'White', 'Terracotta', 'Olive')]],
    ['Soy wax candle', 'Slow-burning soy candle in a reusable glass jar. About 40 hours of burn time.', 699, 50, '🕯️', [opt('Scent', 'Lavender', 'Sandalwood', 'Citrus')]],
    ['Framed botanical print', 'Archival print of a pressed-leaf study in a natural wood frame.', 1599, 12, '🖼️', [opt('Size', 'A4', 'A3')]],
    ['Cotton throw blanket', 'Washed cotton throw with tassel edges. Light enough for summer evenings.', 1899, 18, '🛋️', [opt('Color', 'Grey', 'Mustard', 'Navy')]],
  ],
  'Bags & Accessories': [
    ['Canvas tote bag', 'Heavy 12 oz canvas tote with an inner pocket and reinforced handles.', 799, 60, '👜', [opt('Color', 'Natural', 'Black', 'Olive')]],
    ['Leather card holder', 'Slim full-grain leather holder with four card slots and a centre pocket.', 999, 35, '💳', [opt('Color', 'Tan', 'Black')]],
    ['Everyday backpack', 'Water-resistant 20 L backpack with a padded laptop sleeve that fits up to 15 inches.', 2799, 14, '🎒', [opt('Color', 'Charcoal', 'Forest')]],
    ['Insulated steel bottle', 'Double-wall bottle that keeps drinks cold for 24 hours or hot for 12. 750 ml.', 899, 45, '🥤', [opt('Color', 'Silver', 'Black', 'Teal')]],
  ],
  Clothing: [
    ['Linen shirt', 'Relaxed-fit shirt in washed European linen. Breathable and softer after every wash.', 1799, 22, '👔', [opt('Size', 'S', 'M', 'L', 'XL'), opt('Color', 'White', 'Sky', 'Sage')]],
    ['Organic cotton tee', 'Mid-weight tee in 100% organic cotton with a clean, boxy cut.', 799, 70, '👕', [opt('Size', 'S', 'M', 'L', 'XL'), opt('Color', 'Black', 'White', 'Navy')]],
    ['Knit beanie', 'Chunky rib-knit beanie in soft merino blend.', 599, 0, '🧢', []],
    ['Fleece hoodie', 'Brushed-fleece hoodie with a kangaroo pocket and a roomy hood.', 2199, 4, '🧥', [opt('Size', 'S', 'M', 'L', 'XL')]],
  ],
};

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User, Category, Product, Cart, Wishlist, Order, Address].map((m) => m.deleteMany({})));

  await User.create([
    { name: 'Store Admin', email: 'admin@marigold.test', passwordHash: await bcrypt.hash('Admin@123', 10), role: 'admin' },
    { name: 'Asha Verma', email: 'customer@marigold.test', passwordHash: await bcrypt.hash('Customer@123', 10), role: 'customer', phone: '9876543210' },
  ]);

  let n = 1;
  for (const [catName, items] of Object.entries(catalogue)) {
    const cat = await Category.create({ name: catName, slug: slugify(catName) });
    for (const [name, description, price, stock, kw, variants] of items) {
      await Product.create({ name, description, price, mrp: Math.round((price * (1.15 + (n % 4) * 0.1)) / 10) * 10, stock, variants, category: cat._id, images: makeImages(kw, name, n) });
      n += 1;
    }
  }
  console.log('Seeded. Admin: admin@marigold.test / Admin@123 | Customer: customer@marigold.test / Customer@123');
  await mongoose.disconnect();
})();
