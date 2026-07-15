const { Client } = require('ssh2');

const conn = new Client();
const commands = [
  'sudo bt default 2>&1 | head -30',
  'sudo cat /www/server/panel/default.pl 2>&1 | head -5',
  'ls -la /www/server/panel/data/ 2>&1 | head -20',
  'sudo sqlite3 /www/server/panel/data/default.db "SELECT name FROM sqlite_master WHERE type=\'table\';" 2>&1',
  'sudo sqlite3 /www/server/panel/data/default.db "SELECT * FROM databases WHERE name LIKE \'%kanamir%\' OR name LIKE \'%kanami%\';" 2>&1',
  'sudo sqlite3 /www/server/panel/data/default.db "SELECT id,name,username,password FROM databases LIMIT 10;" 2>&1',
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
