const { Client } = require('ssh2');

const conn = new Client();
const commands = [
  'cat /www/server/panel/data/db.json 2>&1',
  'cat /www/server/panel/config/config.json 2>&1 | head -30',
  'ls -la /www/server/panel/ 2>&1 | head -15',
  'which bt 2>&1',
  'echo rikki | sudo -S bt 14 2>&1 | head -5 || echo SUDO_FAIL',
  'ls /www/server/panel/plugin/ 2>&1 | head -10',
  'find /www -maxdepth 4 -name "root_password.pl" 2>/dev/null',
  'find /www -maxdepth 5 -name "*.pl" -path "*panel*" 2>/dev/null | head -10',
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
