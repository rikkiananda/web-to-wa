const { Client } = require('ssh2');

const conn = new Client();
const commands = [
  'cd /www/wwwroot/kanami.web.id && pwd && ls -la',
  'cd /www/wwwroot/kanami.web.id && test -f .env && echo HAS_ENV || echo NO_ENV',
  'cd /www/wwwroot/kanami.web.id && pm2 list 2>/dev/null || echo NO_PM2_LIST',
  'cd /www/wwwroot/kanami.web.id && curl -s http://127.0.0.1:8080/api/health || echo HEALTH_FAIL',
  'mysql -u kanamir -pkanamiR kanamir -e "SHOW TABLES;" 2>&1',
  'mysql -u kanamir -pkanamiR kanamir -e "SELECT COUNT(*) AS users FROM users;" 2>&1',
  'mysql -u kanamir -pkanamiR kanamir -e "SELECT COUNT(*) AS entries FROM entries;" 2>&1',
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
