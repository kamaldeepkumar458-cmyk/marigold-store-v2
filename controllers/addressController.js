const Address = require('../models/Address');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');

const clean = (b) => {
  const a = {};
  ['fullName', 'phone', 'line1', 'line2', 'city', 'state', 'pincode'].forEach((k) => (a[k] = String(b[k] || '').trim()));
  if (a.fullName.length < 2) throw httpError(400, 'Enter the recipient name.');
  if (!/^\d{10}$/.test(a.phone)) throw httpError(400, 'Phone number must be 10 digits.');
  if (!a.line1) throw httpError(400, 'Enter the address line.');
  if (!a.city) throw httpError(400, 'Enter the city.');
  if (!a.state) throw httpError(400, 'Enter the state.');
  if (!/^\d{6}$/.test(a.pincode)) throw httpError(400, 'Pincode must be 6 digits.');
  return a;
};

exports.list = asyncHandler(async (req, res) => {
  res.json({ addresses: await Address.find({ user: req.user._id }).sort({ createdAt: -1 }) });
});

exports.create = asyncHandler(async (req, res) => {
  const address = await Address.create({ ...clean(req.body), user: req.user._id });
  res.status(201).json({ address });
});

exports.update = asyncHandler(async (req, res) => {
  const address = await Address.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, clean(req.body), { new: true });
  if (!address) throw httpError(404, 'Address not found.');
  res.json({ address });
});

exports.remove = asyncHandler(async (req, res) => {
  const address = await Address.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!address) throw httpError(404, 'Address not found.');
  res.json({ message: 'Address deleted.' });
});
