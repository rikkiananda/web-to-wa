const { Client } = require('ssh2');

const conn = new Client();
const commands = [
  'ss -tlnp 2>/dev/null | grep -E "8080|8081|3000|node"',
  'readlink /proc/2239462/cwd 2>/dev/null || pwdx 2239462 2>/dev/null',
  'tr "\\0" " " < /proc/2239462/cmdline 2>/dev/null; echo',
  'cat /proc/2239462/environ 2>/dev/null | tr "\\0" "\\n" | grep -E "PORT|DB_" || echo NO_ENV_ACCESS',
  'mysql -u kanamiweb -pkanami2 kanamiweb -e "SHOW TABLES;" 2>&1',
  'mysql -u kanamiweb -pkanami2 kanamir -e "SHOW TABLES;" 2>&1',
  'mysql -u kanamir -pkanamiR kanamir -e "SHOW TABLES;" 2>&1',
  'find /www/server/panel/vhost -name "*kanami*" 2>/dev/null',
  'cat /www/server/panel/vhost/nginx/kanami.web.id.conf 2>/dev/null || cat /www/server/panel/vhost/nginx/*.conf 2>/dev/null | grep -A20 kanami | head -40',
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
