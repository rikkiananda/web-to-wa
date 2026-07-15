const Entry = require('../models/entry.model');
const { generateEntryCode } = require('./entry-code.service');
const { sendNewEntryNotification } = require('./whatsapp.service');
const Notification = require('../models/notification.model');
const logger = require('../utils/logger');

/**
 * Submit a new entry
 */
const submitEntry = async (data) => {
  const { name, age, whatsapp, edit_link, software, notes } = data;

  try {
    // Check duplicate
    const existing = await Entry.findByWhatsApp(whatsapp);
    if (existing) {
      throw new Error('DUPLICATE_ENTRY');
    }

    // Generate entry code
    const entry_code = await generateEntryCode();

    // Create entry
    const entryId = await Entry.create({
      entry_code,
      name,
      age: parseInt(age),
      whatsapp,
      edit_link,
      software,
      notes: notes || ''
    });

    // Get the created entry
    const entry = await Entry.findById(entryId);

    // Send notification to judge group (fire-and-forget)
    try {
      const message = formatNewEntryMessage(entry);
      const notifId = await Notification.create({
        entry_id: entryId,
        type: 'new_entry_judge',
        recipient: process.env.WA_GROUP_ID || 'judge_group',
        message,
        status: 'pending'
      });

      await sendNewEntryNotification(message, notifId);
    } catch (err) {
      logger.error('Failed to send new entry notification:', err.message);
    }

    return entry;
  } catch (err) {
    if (err.message === 'DUPLICATE_ENTRY') {
      throw err;
    }

    logger.error('Submit entry failed:', err.message || err);

    if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND' || err.code === 'ER_BAD_DB_ERROR') {
      throw new Error('Database connection failed. Please configure MySQL and run the migrations first.');
    }

    throw new Error(err.message || 'Failed to submit entry');
  }
};

/**
 * Format new entry notification message
 */
const formatNewEntryMessage = (entry) => {
  return `*ENTRY BARU*

ID: ${entry.entry_code}
Nama: ${entry.name}
Umur: ${entry.age}
Software: ${entry.software}
Link Edit: ${entry.edit_link}
${entry.notes ? `Catatan: ${entry.notes}` : ''}

Status: Pending`;
};

module.exports = { submitEntry, formatNewEntryMessage };
