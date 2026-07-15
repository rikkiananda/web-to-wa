const { Client } = require('ssh2');

const conn = new Client();
const commands = [
  'sudo cat /www/server/panel/data/default.db 2>/dev/null | strings | grep -i kanamir | head -5 || echo NO_PANEL_DB',
  'ls /www/server/panel/vhost/mysql/ 2>/dev/null | head -10',
  'cat /www/server/panel/data/db.json 2>/dev/null | head -20 || echo NO_DB_JSON',
  'grep -r kanamir /www/server/panel/ 2>/dev/null | head -10 || echo NO_GREP',
  'mysql -u root -e "SHOW DATABASES;" 2>&1 | head -20',
  'cat /www/server/data/*.json 2>/dev/null | grep -i kanamir | head -5',
  'lsof -i :8080 2>/dev/null | head -5 || ss -tlnp | grep 8080',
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
