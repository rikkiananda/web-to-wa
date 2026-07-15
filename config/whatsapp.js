const path = require('path');
const fs = require('fs');
const logger = require('../utils/logger');

let sock = null;
let connectionStatus = 'disconnected'; // disconnected, connecting, connected, qr_waiting
let qrCode = null;
let baileysModule = null;

async function getBaileys() {
  if (!baileysModule) {
    baileysModule = await import('@whiskeysockets/baileys');
  }
  return baileysModule;
}

async function initWhatsApp() {
  const {
    makeWASocket,
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion
  } = await getBaileys();

  const authDir = process.env.WA_AUTH_DIR || './wa-auth';

  if (!fs.existsSync(authDir)) {
    fs.mkdirSync(authDir, { recursive: true });
  }

  const { state, saveCreds } = await useMultiFileAuthState(authDir);
  const { version } = await fetchLatestBaileysVersion();

  // Close previous socket if exists
  if (sock) {
    try { sock.end(); } catch (_) {}
    sock = null;
  }

  sock = makeWASocket({
    version,
    auth: state,
    printQRInTerminal: true,
    logger: (await import('pino')).default({ level: 'silent' }),
    connectTimeoutMs: 30000,
    keepAliveIntervalMs: 10000,
    retryRequestDelayMs: 500,
  });

  connectionStatus = 'connecting';

  sock.ev.on('connection.update', async (update) => {
    const { connection: conn, lastDisconnect, qr } = update;

    if (qr) {
      connectionStatus = 'qr_waiting';
      qrCode = qr;
      logger.info('WhatsApp QR code received. Please scan to pair.');
    }

    if (conn === 'open') {
      connectionStatus = 'connected';
      qrCode = null;
      logger.info('WhatsApp Bot connected successfully');
    }

    if (conn === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      logger.info(`WhatsApp disconnected. Status code: ${statusCode}`);

      // 401 = logged out / device removed from WA app
      if (statusCode === DisconnectReason.loggedOut || statusCode === 401) {
        logger.warn('WhatsApp logged out. Clearing auth state and re-initializing...');
        connectionStatus = 'disconnected';
        qrCode = null;

        // Clear auth dir so a fresh QR is generated
        try {
          fs.rmSync(authDir, { recursive: true, force: true });
          fs.mkdirSync(authDir, { recursive: true });
        } catch (e) {
          logger.error('Failed to clear auth dir:', e.message);
        }

        // Re-init to show fresh QR
        setTimeout(() => initWhatsApp(), 1000);
      } else {
        // Network error / timeout — just reconnect
        logger.info('WhatsApp reconnecting...');
        connectionStatus = 'connecting';
        setTimeout(() => initWhatsApp(), 2000);
      }
    }
  });

  sock.ev.on('creds.update', saveCreds);
}

/**
 * Force-reset: clear auth state and re-init to get a fresh QR.
 * Call this when "tidak menemukan perangkat" happens.
 */
async function resetWhatsApp() {
  const authDir = process.env.WA_AUTH_DIR || './wa-auth';
  logger.info('Resetting WhatsApp auth state...');

  connectionStatus = 'disconnected';
  qrCode = null;

  if (sock) {
    try { sock.end(); } catch (_) {}
    sock = null;
  }

  try {
    fs.rmSync(authDir, { recursive: true, force: true });
    fs.mkdirSync(authDir, { recursive: true });
  } catch (e) {
    logger.error('Failed to clear auth dir:', e.message);
  }

  await initWhatsApp();
  logger.info('WhatsApp reset complete. New QR will be generated.');
}

function getSocket() {
  return sock;
}

function getConnectionStatus() {
  return { status: connectionStatus, qr: qrCode };
}

module.exports = { initWhatsApp, resetWhatsApp, getSocket, getConnectionStatus };
