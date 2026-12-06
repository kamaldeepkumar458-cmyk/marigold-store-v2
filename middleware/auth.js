const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');

exports.protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) throw httpError(401, 'Please log in to continue.');
  let payload;
  try {
    payload = jwt.verify(header.slice(7), process.env.JWT_SECRET);
  } catch {
    throw httpError(401, 'Your session has expired. Please log in again.');
  }
  const user = await User.findById(payload.id).select('-passwordHash');
  if (!user) throw httpError(401, 'Account not found.');
  req.user = user;
  next();
});

exports.adminOnly = (req, res, next) =>
  req.user && req.user.role === 'admin' ? next() : next(httpError(403, 'Admins only.'));
