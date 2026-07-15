const express = require('express');
const router = express.Router();
const QRCode = require('qrcode');
const { getConnectionStatus, resetWhatsApp, getSocket } = require('../config/whatsapp');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');
const { success, error } = require('../utils/response');

// GET /api/bot/groups - List all groups the bot is in (for finding group JID)
router.get('/groups', async (req, res) => {
  const sock = getSocket();
  if (!sock) return res.status(503).json({ error: 'Bot not connected' });
  try {
    const groups = await sock.groupFetchAllParticipating();
    const list = Object.entries(groups).map(([id, g]) => ({
      id,
      name: g.subject,
      participants: g.participants?.length || 0
    }));
    return res.json({ count: list.length, groups: list });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
});

// POST /api/bot/test-entry - Send fake entry notification to group (no DB needed)
router.post('/test-entry', async (req, res) => {
  const sock = getSocket();
  if (!sock) return res.status(503).json({ error: 'Bot not connected' });

  const groupId = req.body.group_id || process.env.WA_GROUP_ID;
  if (!groupId) {
    return res.status(400).json({
      error: 'Sertakan group_id di body, atau isi WA_GROUP_ID di .env',
      hint: 'Cari group_id lewat GET /api/bot/groups'
    });
  }

  const data = req.body;
  const message =
    `==============================
ENTRY BARU KANAMI APPS
==============================

ID       : ${data.entry_code || 'E0001'}
Nama     : ${data.name || 'Riki'}
Umur     : ${data.age || '20'}
WA       : ${data.whatsapp || '08123456789'}
Software : ${data.software || 'After Effects'}
Link     : ${data.edit_link || 'https://example.com/video'}
Catatan  : ${data.notes || '-'}

Status   : Pending

Silakan buka dashboard untuk review.`;

  try {
    await sock.sendMessage(groupId, { text: message });
    return res.json({ success: true, message: 'Test notification sent!', to: groupId });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
});

// GET /api/bot/status-public - Public status (for QR page polling)
router.get('/status-public', (req, res) => {
  const status = getConnectionStatus();
  res.json({ status: status.status });
});

// GET /api/bot/qr-data - Public QR as base64 image (for JS polling)
router.get('/qr-data', async (req, res) => {
  const status = getConnectionStatus();
  if (status.status === 'qr_waiting' && status.qr) {
    try {
      const qrImage = await QRCode.toDataURL(status.qr, { width: 300, margin: 2 });
      return res.json({ status: 'qr_waiting', qr: qrImage });
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }
  return res.json({ status: status.status, qr: null });
});

// POST /api/bot/reset - Public reset for testing (clear auth + re-pair)
router.post('/reset', async (req, res) => {
  try {
    await resetWhatsApp();
    return res.json({ success: true, message: 'WhatsApp reset. QR baru sedang disiapkan...' });
  } catch (e) {
    return res.status(500).json({ success: false, message: e.message });
  }
});

// GET /api/bot/qr - Public QR scan page with real-time JS polling
router.get('/qr', (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Scan QR WhatsApp Bot</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Segoe UI', system-ui, sans-serif;
      display: flex; align-items: center; justify-content: center;
      min-height: 100vh; background: #0a0a0a; color: #fff;
    }
    .card {
      text-align: center; padding: 40px 36px;
      background: #111; border-radius: 20px;
      border: 1px solid #222; box-shadow: 0 24px 64px rgba(0,0,0,0.6);
      max-width: 420px; width: 92%;
    }
    .logo { font-size: 48px; margin-bottom: 12px; }
    h1 { font-size: 22px; font-weight: 700; margin-bottom: 6px; color: #fff; }
    .sub { color: #666; font-size: 14px; margin-bottom: 28px; line-height: 1.5; }

    /* QR area */
    .qr-area { min-height: 292px; display: flex; align-items: center; justify-content: center; margin-bottom: 24px; }
    .qr-wrap { background: #fff; border-radius: 12px; padding: 14px; display: inline-block; }
    .qr-wrap img { display: block; width: 260px; height: 260px; }
    .qr-placeholder {
      width: 288px; height: 288px; border: 2px dashed #333;
      border-radius: 12px; display: flex; flex-direction: column;
      align-items: center; justify-content: center; color: #444; gap: 12px;
    }
    .spinner {
      width: 36px; height: 36px; border: 3px solid #222;
      border-top-color: #25D366; border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    /* Steps */
    .steps { text-align: left; background: #1a1a1a; border-radius: 12px; padding: 14px 16px; margin-bottom: 20px; }
    .step { display: flex; gap: 10px; padding: 5px 0; font-size: 13px; color: #aaa; line-height: 1.5; }
    .step-num { color: #25D366; font-weight: 700; min-width: 18px; }

    /* Status badge */
    .badge {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 7px 16px; border-radius: 999px;
      font-size: 12px; font-weight: 600; margin-bottom: 16px;
      transition: all 0.3s;
    }
    .badge.waiting { background: #25D36622; color: #25D366; border: 1px solid #25D36644; }
    .badge.connecting { background: #f5a62322; color: #f5a623; border: 1px solid #f5a62344; }
    .badge.connected { background: #25D36633; color: #25D366; border: 1px solid #25D36666; }
    .badge.error { background: #ff444422; color: #ff4444; border: 1px solid #ff444444; }
    .dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor;
           animation: pulse 1.5s ease-in-out infinite; }
    @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }

    /* Reset button */
    .btn-reset {
      background: transparent; color: #666; border: 1px solid #333;
      padding: 8px 18px; border-radius: 8px; font-size: 12px;
      cursor: pointer; transition: all 0.2s; display: inline-block; margin-top: 8px;
    }
    .btn-reset:hover { color: #ff4444; border-color: #ff4444; }
    .btn-reset:disabled { opacity: 0.4; cursor: not-allowed; }

    /* Connected state */
    .connected-box { padding: 20px; }
    .connected-icon { font-size: 72px; margin-bottom: 16px; }
    .connected-title { font-size: 22px; font-weight: 700; color: #25D366; margin-bottom: 8px; }
    .connected-sub { color: #666; font-size: 14px; }

    .hint { color: #333; font-size: 11px; margin-top: 12px; }
  </style>
</head>
<body>
<div class="card" id="main-card">

  <!-- Waiting for QR state (default) -->
  <div id="state-qr">
    <div class="logo">📱</div>
    <h1>Hubungkan WhatsApp Bot</h1>
    <p class="sub">Scan QR code di bawah dengan nomor WhatsApp bot kamu</p>

    <div class="qr-area">
      <div class="qr-placeholder" id="qr-placeholder">
        <div class="spinner"></div>
        <span style="font-size:13px">Memuat QR...</span>
      </div>
      <div class="qr-wrap" id="qr-wrap" style="display:none">
        <img id="qr-img" src="" alt="QR Code">
      </div>
    </div>

    <div class="steps">
      <div class="step"><span class="step-num">1.</span><span>Buka WhatsApp di HP nomor bot</span></div>
      <div class="step"><span class="step-num">2.</span><span>Ketuk ⋮ → <b>Perangkat Tertaut</b> → <b>Tautkan Perangkat</b></span></div>
      <div class="step"><span class="step-num">3.</span><span>Arahkan kamera ke QR di atas</span></div>
    </div>

    <div class="badge waiting" id="status-badge">
      <span class="dot"></span>
      <span id="status-text">Menunggu QR...</span>
    </div>

    <br>
    <button class="btn-reset" id="btn-reset" onclick="resetBot()">
      🔄 Reset & Pair Ulang
    </button>
    <div class="hint">Gunakan tombol ini jika muncul "tidak menemukan perangkat"</div>
  </div>

  <!-- Connected state -->
  <div id="state-connected" style="display:none">
    <div class="connected-icon">✅</div>
    <div class="connected-title">Bot Terhubung!</div>
    <p class="connected-sub">WhatsApp bot aktif dan siap mengirim notifikasi.</p>
    <br>
    <button class="btn-reset" onclick="resetBot()" style="margin-top:16px">
      🔄 Ganti Nomor / Pair Ulang
    </button>
  </div>

</div>

<script>
  let pollInterval = null;
  let lastQr = null;

  function setBadge(type, text) {
    const badge = document.getElementById('status-badge');
    const label = document.getElementById('status-text');
    badge.className = 'badge ' + type;
    label.textContent = text;
  }

  function showQR(qrDataUrl) {
    const img = document.getElementById('qr-img');
    const wrap = document.getElementById('qr-wrap');
    const placeholder = document.getElementById('qr-placeholder');
    if (img.src !== qrDataUrl) {
      img.src = qrDataUrl;
      lastQr = qrDataUrl;
    }
    wrap.style.display = 'inline-block';
    placeholder.style.display = 'none';
    setBadge('waiting', 'Menunggu scan...');
  }

  function showPlaceholder(text) {
    document.getElementById('qr-wrap').style.display = 'none';
    document.getElementById('qr-placeholder').style.display = 'flex';
    document.getElementById('qr-placeholder').innerHTML =
      '<div class="spinner"></div><span style="font-size:13px">' + text + '</span>';
  }

  function showConnected() {
    document.getElementById('state-qr').style.display = 'none';
    document.getElementById('state-connected').style.display = 'block';
    if (pollInterval) { clearInterval(pollInterval); pollInterval = null; }
  }

  async function poll() {
    try {
      const res = await fetch('/api/bot/qr-data');
      const data = await res.json();

      if (data.status === 'connected') {
        showConnected();
        return;
      }

      if (data.status === 'qr_waiting' && data.qr) {
        showQR(data.qr);
        return;
      }

      if (data.status === 'connecting') {
        showPlaceholder('Menghubungkan...');
        setBadge('connecting', 'Menghubungkan...');
        return;
      }

      showPlaceholder('Menginisialisasi...');
      setBadge('connecting', 'Memulai bot...');

    } catch (e) {
      setBadge('error', 'Gagal koneksi ke server');
    }
  }

  async function resetBot() {
    const btn = document.getElementById('btn-reset');
    btn.disabled = true;
    btn.textContent = '⏳ Mereset...';
    showPlaceholder('Reset & memuat QR baru...');
    setBadge('connecting', 'Mereset...');

    // Show QR state again if we were on connected
    document.getElementById('state-qr').style.display = 'block';
    document.getElementById('state-connected').style.display = 'none';

    try {
      await fetch('/api/bot/reset', { method: 'POST' });
    } catch (e) {}

    // Wait a bit then start polling again
    setTimeout(() => {
      btn.disabled = false;
      btn.textContent = '🔄 Reset & Pair Ulang';
      startPolling();
    }, 2000);
  }

  function startPolling() {
    poll(); // immediate
    if (pollInterval) clearInterval(pollInterval);
    pollInterval = setInterval(poll, 3000); // every 3 seconds
  }

  // Start on load
  startPolling();
</script>
</body>
</html>`);
});

// GET /api/bot/status - Check bot connection status (admin only)
router.get('/status', authenticate, authorize('admin'), (req, res) => {
  const status = getConnectionStatus();
  return success(res, status);
});

// POST /api/bot/pair - Get QR code for pairing (admin only)
router.post('/pair', authenticate, authorize('admin'), (req, res) => {
  const status = getConnectionStatus();

  if (status.status === 'connected') {
    return success(res, { status: 'connected', message: 'Bot is already connected' });
  }

  if (status.status === 'qr_waiting' && status.qr) {
    return success(res, { status: 'qr_waiting', qr: status.qr });
  }

  return error(res, 'Bot is not ready for pairing. Current status: ' + status.status, 400);
});

module.exports = router;
