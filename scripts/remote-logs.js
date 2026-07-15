const { Client } = require('ssh2');

const conn = new Client();
const commands = [
  'cat /www/wwwroot/kanami.web.id/.env',
  'find /www/wwwroot/kanami.web.id -name "*.log" 2>/dev/null',
  'ls -la /www/wwwlogs/ 2>/dev/null | grep kanami',
  'tail -50 /www/wwwlogs/kanami.web.id.log 2>/dev/null || echo NO_ACCESS_LOG',
  'cat /www/server/panel/vhost/nginx/kanami.web.id.conf 2>/dev/null || ls /www/server/panel/vhost/nginx/ 2>/dev/null | grep kanami',
  'ps aux | grep "node server.js" | grep -v grep',
  'ls -la /proc/$(pgrep -f "kanami.web.id/server.js" | head -1)/fd 2>/dev/null | head -5 || echo NO_PROC',
  'cat /www/wwwroot/kanami.web.id/../botdiscord.guard/.env 2>/dev/null | grep DB || echo NO_OTHER_ENV',
  'groups rikki',
  'id www',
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
