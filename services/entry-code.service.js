const Entry = require('../models/entry.model');

/**
 * Generate entry code in format E0001, E0002, etc.
 */
const generateEntryCode = async () => {
  const nextNumber = await Entry.getNextEntryNumber();
  return `E${String(nextNumber).padStart(4, '0')}`;
};

module.exports = { generateEntryCode };
