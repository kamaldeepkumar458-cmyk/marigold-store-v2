const Product = require('../models/Product');
const Category = require('../models/Category');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const slugify = require('../utils/slugify');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  name: { name: 1 },
};

const list = (includeInactive) =>
  asyncHandler(async (req, res) => {
    const { search, category, sort = 'newest', minPrice, maxPrice, inStock } = req.query;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 12, 50);
    const query = {};
    if (!includeInactive) query.status = 'active';
    if (search && search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      query.$or = [{ name: rx }, { description: rx }];
    }
    if (category) {
      const cat = await Category.findOne({ slug: category });
      if (!cat) return res.json({ products: [], page: 1, pages: 1, total: 0 });
      query.category = cat._id;
    }
    if (minPrice && !isNaN(minPrice)) query.price = { ...query.price, $gte: Number(minPrice) };
    if (maxPrice && !isNaN(maxPrice)) query.price = { ...query.price, $lte: Number(maxPrice) };
    if (inStock === 'true') query.stock = { $gt: 0 };

    const total = await Product.countDocuments(query);
    const products = await Product.find(query)
      .populate('category', 'name slug')
      .sort(SORTS[sort] || SORTS.newest)
      .skip((page - 1) * limit)
      .limit(limit);
    res.json({ products, page, pages: Math.max(Math.ceil(total / limit), 1), total });
  });

exports.listPublic = list(false);
exports.listAll = list(true);

exports.getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, status: 'active' }).populate('category', 'name slug');
  if (!product) throw httpError(404, 'Product not found.');
  res.json({ product });
});

const clean = async (body) => {
  const name = String(body.name || '').trim();
  const description = String(body.description || '').trim();
  const price = Number(body.price);
  const stock = Number(body.stock);
  const mrp = body.mrp === '' || body.mrp == null ? 0 : Number(body.mrp);
  if (name.length < 2) throw httpError(400, 'Product name is required.');
  if (description.length < 10) throw httpError(400, 'Description must be at least 10 characters.');
  if (!(price > 0)) throw httpError(400, 'Price must be greater than 0.');
  if (isNaN(mrp) || (mrp !== 0 && mrp < price)) throw httpError(400, 'MRP must be equal to or higher than the price.');
  if (!Number.isInteger(stock) || stock < 0) throw httpError(400, 'Stock must be a whole number, 0 or more.');
  if (!body.category || !(await Category.exists({ _id: body.category }))) throw httpError(400, 'Choose a valid category.');
  const images = (Array.isArray(body.images) ? body.images : []).map((s) => String(s).trim()).filter(Boolean);
  if (!images.length) throw httpError(400, 'Add at least one image URL.');
  const variants = (Array.isArray(body.variants) ? body.variants : [])
    .map((v) => ({
      name: String(v.name || '').trim(),
      options: (v.options || []).map((o) => String(o).trim()).filter(Boolean),
    }))
    .filter((v) => v.name && v.options.length);
  const status = body.status === 'inactive' ? 'inactive' : 'active';
  return { name, description, price, mrp, stock, category: body.category, images, variants, status };
};

exports.createProduct = asyncHandler(async (req, res) => {
  const product = await Product.create(await clean(req.body));
  res.status(201).json({ product });
});

exports.updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw httpError(404, 'Product not found.');
  product.set(await clean(req.body));
  await product.save();
  res.json({ product });
});

exports.deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw httpError(404, 'Product not found.');
  res.json({ message: 'Product deleted.' });
});

/* ---------- categories ---------- */
exports.listCategories = asyncHandler(async (req, res) => {
  const cats = await Category.find().sort({ name: 1 });
  const categories = await Promise.all(
    cats.map(async (c) => ({
      _id: c._id,
      name: c.name,
      slug: c.slug,
      productCount: await Product.countDocuments({ category: c._id, status: 'active' }),
    }))
  );
  res.json({ categories });
});

exports.createCategory = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  if (name.length < 2) throw httpError(400, 'Category name is required.');
  if (await Category.exists({ name: new RegExp(`^${escapeRegex(name)}$`, 'i') })) {
    throw httpError(409, 'A category with this name already exists.');
  }
  const category = await Category.create({ name, slug: slugify(name) });
  res.status(201).json({ category });
});

exports.updateCategory = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  if (name.length < 2) throw httpError(400, 'Category name is required.');
  const dup = await Category.findOne({ name: new RegExp(`^${escapeRegex(name)}$`, 'i'), _id: { $ne: req.params.id } });
  if (dup) throw httpError(409, 'A category with this name already exists.');
  const category = await Category.findByIdAndUpdate(req.params.id, { name, slug: slugify(name) }, { new: true });
  if (!category) throw httpError(404, 'Category not found.');
  res.json({ category });
});

exports.deleteCategory = asyncHandler(async (req, res) => {
  if (await Product.exists({ category: req.params.id })) {
    throw httpError(400, 'Move or delete the products in this category first.');
  }
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) throw httpError(404, 'Category not found.');
  res.json({ message: 'Category deleted.' });
});
