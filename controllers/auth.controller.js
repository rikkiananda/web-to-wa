const { login } = require('../services/auth.service');
const User = require('../models/user.model');
const { success, error, unauthorized } = require('../utils/response');
const logger = require('../utils/logger');

/**
 * POST /api/auth/login
 */
const loginController = async (req, res) => {
  try {
    const { username, password } = req.body;
    const result = await login(username, password);
    return success(res, result, 'Login successful');
  } catch (err) {
    if (err.message === 'Invalid username or password') {
      return unauthorized(res, err.message);
    }
    logger.error('Login error:', err);
    return error(res, 'Login failed', 500);
  }
};

/**
 * GET /api/auth/me
 */
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return unauthorized(res, 'User not found');
    }
    return success(res, user);
  } catch (err) {
    logger.error('Get me error:', err);
    return error(res, 'Failed to get user info', 500);
  }
};

module.exports = { loginController, getMe };
