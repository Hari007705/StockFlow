const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

// Runs after express-validator rules and returns all field errors in one response.
const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = {};
  result.array().forEach((err) => {
    if (!errors[err.path]) errors[err.path] = err.msg;
  });
  return next(new ApiError(400, 'Validation failed', errors));
};

module.exports = validate;
