const { Client } = require('ssh2');

const conn = new Client();
const commands = [
  'cat /www/wwwroot/kanami.web.id/.env',
  'ss -tlnp | grep 8080',
  'ps aux | grep -E "node|server.js" | grep -v grep',
  'ls -la /www/wwwroot/kanami.web.id/wa-auth/ | head -10',
  'curl -s -H "Cookie:" http://127.0.0.1:8080/api/health 2>&1 | head -5',
  'curl -s http://127.0.0.1:8080/api/health 2>&1 | head -5',
];

conn
  .on('ready', () => {
    conn.exec(commands.join(' ; echo "===" ; '), (err, stream) => {
      if (err) {
        console.error(err.message);
        process.exit(1);
      }
      let out = '';
      stream.on('data', (d) => (out += d));
      stream.stderr.on('data', (d) => (out += d));
      stream.on('close', () => {
        console.log(out);
        conn.end();
      });
    });
  })
  .on('error', (err) => {
    console.error('SSH_ERR:', err.message);
    process.exit(1);
  })
  .connect({
    host: '192.168.1.12',
    port: 22,
    username: 'rikki',
    password: 'rikki',
    readyTimeout: 15000,
  });
