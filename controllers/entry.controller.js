const { submitEntry } = require('../services/entry.service');
const Entry = require('../models/entry.model');
const { success, created, error, notFound } = require('../utils/response');
const logger = require('../utils/logger');

/**
 * POST /api/entries - Submit new entry
 */
const createEntry = async (req, res) => {
  try {
    const entry = await submitEntry(req.body);
    return created(res, entry, 'Entry submitted successfully');
  } catch (err) {
    if (err.message === 'DUPLICATE_ENTRY') {
      return error(res, 'This WhatsApp number has already submitted an entry', 409);
    }
    logger.error('Create entry error:', err);
    return error(res, err.message || 'Failed to submit entry', 500);
  }
};

/**
 * GET /api/entries/check/:whatsapp - Check if number already applied
 */
const checkDuplicate = async (req, res) => {
  try {
    const { whatsapp } = req.params;
    const existing = await Entry.findByWhatsApp(whatsapp);
    
    if (existing) {
      return success(res, { exists: true, entry_code: existing.entry_code, status: existing.status });
    }
    
    return success(res, { exists: false });
  } catch (err) {
    logger.error('Check duplicate error:', err);
    return error(res, 'Failed to check entry', 500);
  }
};

module.exports = { createEntry, checkDuplicate };
