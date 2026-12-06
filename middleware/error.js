const httpError = require('../utils/httpError');

exports.notFound = (req, res, next) => next(httpError(404, `Route not found: ${req.method} ${req.originalUrl}`));

exports.errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message;
  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  } else if (err.name === 'CastError') {
    status = 404;
    message = 'Record not found.';
  } else if (err.code === 11000) {
    status = 409;
    message = 'That value already exists.';
  }
  if (status === 500) {
    console.error(err);
    message = 'Server error. Please try again.';
  }
  res.status(status).json({ message });
};
