/**
 * SSH Tunnel ke aaPanel MySQL
 * Jalankan: node tunnel.js
 * Lalu di terminal lain: npm start
 */

const { Client } = require('ssh2');
const net = require('net');

const SSH_HOST = '192.168.1.12';
const SSH_PORT = 22;
const SSH_USER = 'rikki';
const SSH_PASS = 'rikki';

const LOCAL_PORT = 3307;
const REMOTE_HOST = '127.0.0.1';
const REMOTE_PORT = 3306;

console.log(`\n🔐 SSH Tunnel: localhost:${LOCAL_PORT} → ${SSH_HOST}:${REMOTE_PORT} (MySQL)\n`);

const server = net.createServer((localSocket) => {
  const sshClient = new Client();

  sshClient.on('ready', () => {
    sshClient.forwardOut(
      '127.0.0.1', LOCAL_PORT,
      REMOTE_HOST, REMOTE_PORT,
      (err, stream) => {
        if (err) {
          console.error('Forward error:', err.message);
          localSocket.end();
          sshClient.end();
          return;
        }
        localSocket.pipe(stream).pipe(localSocket);
        stream.on('close', () => { sshClient.end(); localSocket.end(); });
        localSocket.on('close', () => { sshClient.end(); });
      }
    );
  });

  sshClient.on('error', (err) => {
    console.error('SSH error:', err.message);
    localSocket.end();
  });

  sshClient.connect({
    host: SSH_HOST,
    port: SSH_PORT,
    username: SSH_USER,
    password: SSH_PASS,
    readyTimeout: 10000,
  });
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Port ${LOCAL_PORT} sudah dipakai. Tutup proses lain atau ganti LOCAL_PORT.`);
  } else {
    console.error('Server error:', err.message);
  }
  process.exit(1);
});

server.listen(LOCAL_PORT, '127.0.0.1', () => {
  console.log(`✅ Tunnel aktif di localhost:${LOCAL_PORT}`);
  console.log(`📦 Sekarang jalankan di terminal lain: npm start\n`);
  console.log(`   (Tekan Ctrl+C untuk menutup tunnel)\n`);
});
