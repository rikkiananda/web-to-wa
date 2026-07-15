const express = require('express');
const router = express.Router();
const { listEntries, getEntryDetail, acceptEntry, rejectEntry } = require('../controllers/judge.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');
const { judgeActionValidation } = require('../middlewares/validator.middleware');

// All judge routes require authentication and judge/admin role
router.use(authenticate);
router.use(authorize('admin', 'judge'));

// GET /api/judge/entries
router.get('/entries', listEntries);

// GET /api/judge/entries/:id
router.get('/entries/:id', getEntryDetail);

// PUT /api/judge/entries/:id/accept
router.put('/entries/:id/accept', judgeActionValidation, acceptEntry);

// PUT /api/judge/entries/:id/reject
router.put('/entries/:id/reject', judgeActionValidation, rejectEntry);

module.exports = router;
