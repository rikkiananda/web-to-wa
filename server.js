require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');

const entryRoutes = require('./routes/entry.routes');
const authRoutes = require('./routes/auth.routes');
const judgeRoutes = require('./routes/judge.routes');
const adminRoutes = require('./routes/admin.routes');
const botRoutes = require('./routes/bot.routes');
const { initWhatsApp } = require('./config/whatsapp');
const logger = require('./utils/logger');

const app = express();
const PORT = process.env.PORT || 8080;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use('/apply', express.static(path.join(__dirname, 'public/entry')));
app.use('/dashboard', express.static(path.join(__dirname, 'public/dashboard')));

// API Routes
app.use('/api/entries', entryRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/judge', judgeRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/bot', botRoutes);

// Root redirect to entry form
app.get('/', (req, res) => {
  res.redirect('/apply');
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// SPA fallback for dashboard
app.use('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public/dashboard/index.html'));
});

// Initialize WhatsApp and start server
async function startServer() {
  try {
    // Initialize WhatsApp bot
    await initWhatsApp();
    logger.info('WhatsApp Bot initialized');
  } catch (err) {
    logger.warn('WhatsApp Bot failed to initialize:', err.message);
  }

  app.listen(PORT, () => {
    logger.info(`Server running on port ${PORT}`);
    logger.info(`Entry form: http://localhost:${PORT}/apply`);
    logger.info(`Dashboard: http://localhost:${PORT}/dashboard`);
  });
}

startServer();

module.exports = app;
