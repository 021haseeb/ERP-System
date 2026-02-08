// Centralized Express error handler.
// Keep responses consistent and avoid leaking internals in production.

const isProd = process.env.NODE_ENV === 'production';

module.exports = (err, req, res, next) => {
  // eslint-disable-line no-unused-vars
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Server error';

  // Mongoose: bad ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid resource id';
  }

  // Mongoose: validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
  }

  // Mongoose: duplicate key
  if (err.code === 11000) {
    statusCode = 400;
    message = 'Duplicate field value';
  }

  const payload = {
    success: false,
    message,
  };

  if (!isProd) {
    payload.error = {
      name: err.name,
      stack: err.stack,
    };
  }

  res.status(statusCode).json(payload);
};
