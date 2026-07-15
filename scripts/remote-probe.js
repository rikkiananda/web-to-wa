const { Client } = require('ssh2');

const conn = new Client();
const commands = [
  'node -v 2>/dev/null || echo NO_NODE',
  'npm -v 2>/dev/null || echo NO_NPM',
  'pm2 -v 2>/dev/null || echo NO_PM2',
  'mysql --version 2>/dev/null || echo NO_MYSQL_CLI',
  'ss -tlnp 2>/dev/null | grep 3306 || echo NO_3306',
  'ss -tlnp 2>/dev/null | grep 8080 || echo NO_8080',
  'ls -la /www/wwwroot/ 2>/dev/null | head -20',
  'ls -la ~/bot_web 2>/dev/null || echo NO_BOT_WEB',
  'find /www/wwwroot -maxdepth 3 -name server.js 2>/dev/null | head -10',
];

conn
  .on('ready', () => {
    conn.exec(commands.join(' ; echo "---" ; '), (err, stream) => {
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
