const Entry = require('../models/entry.model');
const Notification = require('../models/notification.model');
const { sendResultNotification } = require('../services/whatsapp.service');
const { success, error, notFound } = require('../utils/response');
const logger = require('../utils/logger');

/**
 * GET /api/judge/entries - List all entries
 */
const listEntries = async (req, res) => {
  try {
    const { status } = req.query;
    const entries = await Entry.findAll(status || null);
    const counts = await Entry.getCountByStatus();

    // Format counts as object
    const countObj = { pending: 0, accepted: 0, rejected: 0 };
    counts.forEach(c => { countObj[c.status] = c.count; });

    return success(res, { entries, counts: countObj });
  } catch (err) {
    logger.error('List entries error:', err);
    return error(res, 'Failed to fetch entries', 500);
  }
};

/**
 * GET /api/judge/entries/:id - Get entry detail
 */
const getEntryDetail = async (req, res) => {
  try {
    const { id } = req.params;
    const entry = await Entry.findById(id);

    if (!entry) {
      return notFound(res, 'Entry not found');
    }

    return success(res, entry);
  } catch (err) {
    logger.error('Get entry detail error:', err);
    return error(res, 'Failed to fetch entry', 500);
  }
};

/**
 * PUT /api/judge/entries/:id/accept
 */
const acceptEntry = async (req, res) => {
  try {
    const { id } = req.params;
    const { judge_note } = req.body;

    const entry = await Entry.findById(id);
    if (!entry) {
      return notFound(res, 'Entry not found');
    }

    if (entry.status !== 'pending') {
      return error(res, `Entry already ${entry.status}`, 400);
    }

    // Update status
    await Entry.updateStatus(id, 'accepted', req.user.id, judge_note || null);

    // Send notification to candidate (fire-and-forget)
    try {
      const notifId = await Notification.create({
        entry_id: id,
        type: 'result_candidate',
        recipient: entry.whatsapp,
        message: `Accepted notification for ${entry.entry_code}`,
        status: 'pending'
      });
      await sendResultNotification(entry.whatsapp, entry.entry_code, 'accepted', notifId);
    } catch (notifErr) {
      logger.error('Failed to send acceptance notification:', notifErr.message);
    }

    const updated = await Entry.findById(id);
    return success(res, updated, 'Entry accepted successfully');
  } catch (err) {
    logger.error('Accept entry error:', err);
    return error(res, 'Failed to accept entry', 500);
  }
};

/**
 * PUT /api/judge/entries/:id/reject
 */
const rejectEntry = async (req, res) => {
  try {
    const { id } = req.params;
    const { judge_note } = req.body;

    const entry = await Entry.findById(id);
    if (!entry) {
      return notFound(res, 'Entry not found');
    }

    if (entry.status !== 'pending') {
      return error(res, `Entry already ${entry.status}`, 400);
    }

    // Update status
    await Entry.updateStatus(id, 'rejected', req.user.id, judge_note || null);

    // Send notification to candidate (fire-and-forget)
    try {
      const notifId = await Notification.create({
        entry_id: id,
        type: 'result_candidate',
        recipient: entry.whatsapp,
        message: `Rejected notification for ${entry.entry_code}`,
        status: 'pending'
      });
      await sendResultNotification(entry.whatsapp, entry.entry_code, 'rejected', notifId);
    } catch (notifErr) {
      logger.error('Failed to send rejection notification:', notifErr.message);
    }

    const updated = await Entry.findById(id);
    return success(res, updated, 'Entry rejected successfully');
  } catch (err) {
    logger.error('Reject entry error:', err);
    return error(res, 'Failed to reject entry', 500);
  }
};

module.exports = { listEntries, getEntryDetail, acceptEntry, rejectEntry };
