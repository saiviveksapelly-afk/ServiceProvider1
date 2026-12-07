import { body, validationResult } from 'express-validator';

const collectValidationErrors = (req, _res, next) => {
  req.validationErrors = validationResult(req).array().map(({ path, msg }) => ({
    field: path,
    message: msg,
  }));
  next();
};

export const validateRegistration = [
  body('name')
    .isString().withMessage('Name must be a string.')
    .bail()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters.'),
  body('email')
    .isString().withMessage('Email must be a string.')
    .bail()
    .trim()
    .normalizeEmail()
    .isEmail().withMessage('Enter a valid email address.')
    .bail()
    .isLength({ max: 254 }).withMessage('Email cannot exceed 254 characters.'),
  body('password')
    .isString().withMessage('Password must be a string.')
    .bail()
    .isLength({ min: 8, max: 128 }).withMessage('Password must be between 8 and 128 characters.'),
  collectValidationErrors,
];

export const validateLogin = [
  body('email')
    .isString().withMessage('Email must be a string.')
    .bail()
    .trim()
    .normalizeEmail()
    .isEmail().withMessage('Enter a valid email address.'),
  body('password')
    .isString().withMessage('Password must be a string.')
    .bail()
    .notEmpty().withMessage('Password is required.'),
  collectValidationErrors,
];
