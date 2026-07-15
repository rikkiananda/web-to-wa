const pool = require('../config/database');

const User = {
  // Find user by username
  findByUsername: async (username) => {
    const [rows] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
    return rows[0];
  },

  // Find user by ID
  findById: async (id) => {
    const [rows] = await pool.query('SELECT id, username, full_name, role, created_at, updated_at FROM users WHERE id = ?', [id]);
    return rows[0];
  },

  // Get all users (admin only)
  findAll: async () => {
    const [rows] = await pool.query('SELECT id, username, full_name, role, created_at, updated_at FROM users ORDER BY created_at DESC');
    return rows;
  },

  // Create new user
  create: async ({ username, password_hash, full_name, role }) => {
    const [result] = await pool.query(
      'INSERT INTO users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)',
      [username, password_hash, full_name, role]
    );
    return result.insertId;
  },

  // Update user
  update: async (id, { full_name, role, password_hash }) => {
    if (password_hash) {
      await pool.query(
        'UPDATE users SET full_name = ?, role = ?, password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [full_name, role, password_hash, id]
      );
    } else {
      await pool.query(
        'UPDATE users SET full_name = ?, role = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [full_name, role, id]
      );
    }
  },

  // Delete user (soft delete - deactivate)
  delete: async (id) => {
    await pool.query('DELETE FROM users WHERE id = ?', [id]);
  }
};

module.exports = User;
