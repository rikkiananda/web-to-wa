const { body, param, validationResult } = require('express-validator');
const { error } = require('../utils/response');

/**
 * Handle validation errors
 */
const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return error(res, 'Validation failed', 422, errors.array());
  }
  next();
};

// Entry submission validation rules
const entryValidation = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ max: 100 }).withMessage('Name must be less than 100 characters'),
  body('age')
    .notEmpty().withMessage('Age is required')
    .isInt({ min: 10, max: 100 }).withMessage('Age must be between 10 and 100'),
  body('whatsapp')
    .trim()
    .notEmpty().withMessage('WhatsApp number is required')
    .matches(/^[0-9+\-\s()]{8,20}$/).withMessage('Invalid WhatsApp number format'),
  body('edit_link')
    .trim()
    .notEmpty().withMessage('Edit link is required')
    .isURL({ protocols: ['http', 'https'] }).withMessage('Edit link must be a valid URL'),
  body('software')
    .trim()
    .notEmpty().withMessage('Software is required')
    .isLength({ max: 100 }).withMessage('Software must be less than 100 characters'),
  body('notes')
    .optional()
    .isLength({ max: 500 }).withMessage('Notes must be less than 500 characters'),
  handleValidation
];

// Login validation rules
const loginValidation = [
  body('username')
    .trim()
    .notEmpty().withMessage('Username is required'),
  body('password')
    .notEmpty().withMessage('Password is required'),
  handleValidation
];

// User creation validation rules
const userValidation = [
  body('username')
    .trim()
    .notEmpty().withMessage('Username is required')
    .isLength({ min: 3, max: 50 }).withMessage('Username must be 3-50 characters')
    .matches(/^[a-zA-Z0-9_]+$/).withMessage('Username can only contain letters, numbers, and underscore'),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('full_name')
    .trim()
    .notEmpty().withMessage('Full name is required')
    .isLength({ max: 100 }).withMessage('Full name must be less than 100 characters'),
  body('role')
    .trim()
    .notEmpty().withMessage('Role is required')
    .isIn(['admin', 'judge']).withMessage('Role must be admin or judge'),
  handleValidation
];

// User update validation rules
const userUpdateValidation = [
  body('full_name')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Full name must be less than 100 characters'),
  body('role')
    .optional()
    .trim()
    .isIn(['admin', 'judge']).withMessage('Role must be admin or judge'),
  body('password')
    .optional()
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  handleValidation
];

// Judge action validation rules
const judgeActionValidation = [
  body('judge_note')
    .optional()
    .isLength({ max: 500 }).withMessage('Note must be less than 500 characters'),
  handleValidation
];

module.exports = {
  entryValidation,
  loginValidation,
  userValidation,
  userUpdateValidation,
  judgeActionValidation,
  handleValidation
};
