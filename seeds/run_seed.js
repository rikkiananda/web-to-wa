/**
 * Seed script - Creates default admin account
 * Run: node seeds/run_seed.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');

async function seed() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME
  });

  try {
    // Check if admin already exists
    const [existing] = await pool.query('SELECT id FROM users WHERE username = ?', ['admin']);
    if (existing.length > 0) {
      console.log('Admin account already exists. Skipping seed.');
      process.exit(0);
    }

    // Hash password
    const password = 'admin123';
    const password_hash = await bcrypt.hash(password, 10);

    // Insert admin
    await pool.query(
      'INSERT INTO users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)',
      ['admin', password_hash, 'Administrator', 'admin']
    );

    console.log('Admin account created successfully!');
    console.log('Username: admin');
    console.log('Password: admin123');
    console.log('IMPORTANT: Change this password immediately after first login!');
  } catch (err) {
    console.error('Seed error:', err.message);
  } finally {
    await pool.end();
  }
}

seed();
