const express = require('express');
const router = express.Router();
const { listUsers, createUser, updateUser, deleteUser, listNotifications, retryNotif } = require('../controllers/admin.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');
const { userValidation, userUpdateValidation } = require('../middlewares/validator.middleware');

// All admin routes require authentication and admin role
router.use(authenticate);
router.use(authorize('admin'));

// User management
router.get('/users', listUsers);
router.post('/users', userValidation, createUser);
router.put('/users/:id', userUpdateValidation, updateUser);
router.delete('/users/:id', deleteUser);

// Notifications
router.get('/notifications', listNotifications);
router.post('/notifications/:id/retry', retryNotif);

module.exports = router;
