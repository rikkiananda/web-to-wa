const express = require('express');
const router = express.Router();
const { createEntry, checkDuplicate } = require('../controllers/entry.controller');
const { entryValidation } = require('../middlewares/validator.middleware');

// POST /api/entries - Submit new entry
router.post('/', entryValidation, createEntry);

// GET /api/entries/check/:whatsapp - Check duplicate
router.get('/check/:whatsapp', checkDuplicate);

module.exports = router;
