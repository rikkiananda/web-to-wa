const express = require('express');
const router = express.Router();
const { loginController, getMe } = require('../controllers/auth.controller');
const { loginValidation } = require('../middlewares/validator.middleware');
const { authenticate } = require('../middlewares/auth.middleware');

// POST /api/auth/login
router.post('/login', loginValidation, loginController);

// GET /api/auth/me
router.get('/me', authenticate, getMe);

module.exports = router;
