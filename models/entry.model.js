const pool = require('../config/database');

const Entry = {
  // Create new entry
  create: async ({ entry_code, name, age, whatsapp, edit_link, software, notes }) => {
    const [result] = await pool.query(
      `INSERT INTO entries (entry_code, name, age, whatsapp, edit_link, software, notes, status, submitted_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', NOW())`,
      [entry_code, name, age, whatsapp, edit_link, software, notes]
    );
    return result.insertId;
  },

  // Find entry by ID
  findById: async (id) => {
    const [rows] = await pool.query(
      `SELECT e.*, u.full_name as judge_name 
       FROM entries e 
       LEFT JOIN users u ON e.judged_by = u.id 
       WHERE e.id = ?`,
      [id]
    );
    return rows[0];
  },

  // Find entry by entry code
  findByCode: async (entryCode) => {
    const [rows] = await pool.query('SELECT * FROM entries WHERE entry_code = ?', [entryCode]);
    return rows[0];
  },

  // Check if WhatsApp number already submitted
  findByWhatsApp: async (whatsapp) => {
    const [rows] = await pool.query('SELECT * FROM entries WHERE whatsapp = ?', [whatsapp]);
    return rows[0];
  },

  // Get all entries with optional status filter
  findAll: async (status = null) => {
    let query = `SELECT e.*, u.full_name as judge_name 
                 FROM entries e 
                 LEFT JOIN users u ON e.judged_by = u.id`;
    const params = [];

    if (status) {
      query += ' WHERE e.status = ?';
      params.push(status);
    }

    query += ' ORDER BY e.submitted_at DESC';

    const [rows] = await pool.query(query, params);
    return rows;
  },

  // Get entry count by status
  getCountByStatus: async () => {
    const [rows] = await pool.query(
      `SELECT status, COUNT(*) as count FROM entries GROUP BY status`
    );
    return rows;
  },

  // Update entry status (accept/reject)
  updateStatus: async (id, status, judged_by, judge_note) => {
    await pool.query(
      `UPDATE entries SET status = ?, judged_by = ?, judge_note = ?, judged_at = NOW(), updated_at = NOW() WHERE id = ?`,
      [status, judged_by, judge_note, id]
    );
  },

  // Get next entry number
  getNextEntryNumber: async () => {
    const [rows] = await pool.query('SELECT MAX(id) as max_id FROM entries');
    return (rows[0].max_id || 0) + 1;
  }
};

module.exports = Entry;
