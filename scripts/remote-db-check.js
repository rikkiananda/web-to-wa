const { Client } = require('ssh2');

const conn = new Client();
const commands = [
  'mysql -u kanamiweb -pkanami2 -e "SHOW DATABASES;" 2>&1',
  'mysql -u kanamiweb -pkanami2 -e "SELECT user,host FROM mysql.user WHERE user LIKE \'%kanami%\';" 2>&1',
  'mysql -u kanamiweb -pkanami2 -e "SHOW GRANTS;" 2>&1',
  'ls -la /www/server/mysql/ 2>&1 | head -5',
  'cat /www/server/mysql/mysql-db.log 2>/dev/null | tail -20 || echo NO_LOG',
  'find /www -name "*.sql" -path "*kanamir*" 2>/dev/null | head -5',
  'find /www/wwwroot/kanami.web.id -type f -name "*.log" 2>/dev/null',
  'journalctl -u mysql --no-pager -n 5 2>/dev/null || echo NO_JOURNAL',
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
