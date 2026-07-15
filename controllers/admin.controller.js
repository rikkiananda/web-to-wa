const User = require('../models/user.model');
const Notification = require('../models/notification.model');
const { retryNotification } = require('../services/whatsapp.service');
const { hashPassword } = require('../services/auth.service');
const { success, created, error, notFound } = require('../utils/response');
const logger = require('../utils/logger');

const listUsers = async (req, res) => {
  try {
    const users = await User.findAll();
    return success(res, users);
  } catch (err) {
    logger.error('List users error:', err);
    return error(res, 'Failed to fetch users', 500);
  }
};

const createUser = async (req, res) => {
  try {
    const { username, password, full_name, role } = req.body;

    const existing = await User.findByUsername(username);
    if (existing) {
      return error(res, 'Username already exists', 409);
    }

    const password_hash = await hashPassword(password);
    const userId = await User.create({ username, password_hash, full_name, role });
    const user = await User.findById(userId);

    return created(res, user, 'User created successfully');
  } catch (err) {
    logger.error('Create user error:', err);
    return error(res, 'Failed to create user', 500);
  }
};

const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { full_name, role, password } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return notFound(res, 'User not found');
    }

    const password_hash = password ? await hashPassword(password) : null;

    await User.update(id, {
      full_name: full_name || user.full_name,
      role: role || user.role,
      password_hash
    });

    const updated = await User.findById(id);
    return success(res, updated, 'User updated successfully');
  } catch (err) {
    logger.error('Update user error:', err);
    return error(res, 'Failed to update user', 500);
  }
};

const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);
    if (!user) {
      return notFound(res, 'User not found');
    }

    if (parseInt(id) === req.user.id) {
      return error(res, 'Cannot delete your own account', 400);
    }

    await User.delete(id);
    return success(res, null, 'User deleted successfully');
  } catch (err) {
    logger.error('Delete user error:', err);
    return error(res, 'Failed to delete user', 500);
  }
};

const listNotifications = async (req, res) => {
  try {
    const { type, status } = req.query;
    const notifications = await Notification.findAll(type || null, status || null);
    return success(res, notifications);
  } catch (err) {
    logger.error('List notifications error:', err);
    return error(res, 'Failed to fetch notifications', 500);
  }
};

const retryNotif = async (req, res) => {
  try {
    const { id } = req.params;
    await retryNotification(id);
    const notif = await Notification.findById(id);
    return success(res, notif, 'Notification retry successful');
  } catch (err) {
    if (err.message === 'Notification not found') {
      return notFound(res, err.message);
    }
    if (err.message === 'Only failed notifications can be retried') {
      return error(res, err.message, 400);
    }
    logger.error('Retry notification error:', err);
    return error(res, 'Failed to retry notification', 500);
  }
};

module.exports = { listUsers, createUser, updateUser, deleteUser, listNotifications, retryNotif };

