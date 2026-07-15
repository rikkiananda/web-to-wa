const { getSocket } = require('../config/whatsapp');
const logger = require('../utils/logger');

/**
 * Send text message to a JID (user or group)
 */
const sendMessage = async (jid, text) => {
  const sock = getSocket();
  if (!sock) {
    throw new Error('WhatsApp bot is not connected');
  }

  await sock.sendMessage(jid, { text });
  logger.info(`Message sent to ${jid}`);
};

/**
 * Send new entry notification to judge group
 */
const sendNewEntryNotification = async (message_data, notifId) => {
  const Notification = require('../models/notification.model');
  const groupId = process.env.WA_GROUP_ID;

  if (!groupId) {
    logger.warn('WA_GROUP_ID not configured, skipping notification');
    await Notification.updateStatus(notifId, 'failed', 'WA_GROUP_ID not configured');
    return;
  }

  // Assuming message_data might be raw text previously, but if it's an object we format it.
  // We'll just build a clean text format string in the service for the final production flow.
  const data = typeof message_data === 'object' ? message_data : {};
  const textMessage = 
`==============================
ENTRY BARU KANAMI APPS
==============================

ID       : ${data.entry_code || 'TBD'}
Nama     : ${data.name || 'Unknown'}
Umur     : ${data.age || 'Unknown'}
WA       : ${data.whatsapp || 'Unknown'}
Software : ${data.software || 'Unknown'}
Link     : ${data.edit_link || 'Unknown'}
Catatan  : ${data.notes || '-'}

Status   : Pending

Silakan buka dashboard untuk review.`;

  try {
    const sock = getSocket();
    if (!sock) throw new Error('WhatsApp bot is not connected');

    await sock.sendMessage(groupId, { 
      text: typeof message_data === 'string' ? message_data.replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '') : textMessage
    });
    await Notification.updateStatus(notifId, 'sent');
  } catch (err) {
    logger.error('Failed to send WA message:', err.message);
    await Notification.updateStatus(notifId, 'failed', err.message);
  }
};

/**
 * Send result notification to candidate
 */
const sendResultNotification = async (whatsapp, entryCode, status, notifId) => {
  const Notification = require('../models/notification.model');

  // Format WhatsApp number to JID
  let jid = whatsapp.replace(/[^0-9]/g, '');
  if (!jid.endsWith('@s.whatsapp.net')) {
    jid = jid + '@s.whatsapp.net';
  }

  let message;
  if (status === 'accepted') {
    message = `Selamat! Entry ${entryCode} Anda telah diterima di komunitas editing video kami. Selamat bergabung!`;
  } else {
    message = `Terima kasih telah mendaftar (Entry ${entryCode}). Saat ini Anda belum lolos seleksi. Tetap semangat dan terus berkarya!`;
  }

  try {
    await sendMessage(jid, message);
    await Notification.updateStatus(notifId, 'sent');
  } catch (err) {
    logger.error('Failed to send result WA message:', err.message);
    await Notification.updateStatus(notifId, 'failed', err.message);
  }
};

/**
 * Retry a failed notification
 */
const retryNotification = async (notifId) => {
  const Notification = require('../models/notification.model');
  const notif = await Notification.findById(notifId);

  if (!notif) {
    throw new Error('Notification not found');
  }

  if (notif.status !== 'failed') {
    throw new Error('Only failed notifications can be retried');
  }

  await Notification.updateStatus(notifId, 'pending', null);

  try {
    await sendMessage(notif.recipient, notif.message);
    await Notification.updateStatus(notifId, 'sent');
  } catch (err) {
    await Notification.updateStatus(notifId, 'failed', err.message);
    throw err;
  }
};

module.exports = { sendMessage, sendNewEntryNotification, sendResultNotification, retryNotification };
