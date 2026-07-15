const { Client } = require('ssh2');

const conn = new Client();
const sudo = (cmd) => `echo 'rikki' | sudo -S ${cmd} 2>&1`;
const commands = [
  sudo('cat /www/server/panel/default.pl'),
  sudo('sqlite3 /www/server/panel/data/default.db "SELECT id,name,username,password FROM databases;"'),
  sudo('cat /www/server/panel/data/db.json 2>/dev/null || echo NO_DB_JSON'),
  sudo('grep -r "mysql_root" /www/server/panel/data/ 2>/dev/null | head -5'),
  sudo('bt default'),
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
    readyTimeout: 20000,
  });
