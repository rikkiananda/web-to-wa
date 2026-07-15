const pool = require('../config/database');

const Notification = {
  // Create notification log
  create: async ({ entry_id, type, recipient, message, status = 'pending' }) => {
    const [result] = await pool.query(
      `INSERT INTO notification_log (entry_id, type, recipient, message, status) 
       VALUES (?, ?, ?, ?, ?)`,
      [entry_id, type, recipient, message, status]
    );
    return result.insertId;
  },

  // Update notification status
  updateStatus: async (id, status, error_message = null) => {
    const sentAt = status === 'sent' ? new Date() : null;
    await pool.query(
      `UPDATE notification_log SET status = ?, error_message = ?, sent_at = ? WHERE id = ?`,
      [status, error_message, sentAt, id]
    );
  },

  // Find by ID
  findById: async (id) => {
    const [rows] = await pool.query('SELECT * FROM notification_log WHERE id = ?', [id]);
    return rows[0];
  },

  // Get all notifications with optional filters
  findAll: async (type = null, status = null) => {
    let query = 'SELECT * FROM notification_log WHERE 1=1';
    const params = [];

    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    query += ' ORDER BY created_at DESC';

    const [rows] = await pool.query(query, params);
    return rows;
  },

  // Get failed notifications
  findFailed: async () => {
    const [rows] = await pool.query(
      "SELECT * FROM notification_log WHERE status = 'failed' ORDER BY created_at DESC"
    );
    return rows;
  }
};

module.exports = Notification;
