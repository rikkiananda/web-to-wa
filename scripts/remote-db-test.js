const { Client } = require('ssh2');

const conn = new Client();
const commands = [
  'mysql -u kanamiR -pkanamiR -e "SHOW DATABASES;" 2>&1',
  'mysql -u kanamiR -pkanamiR kanamir -e "SHOW TABLES;" 2>&1',
  'mysql -u kanamiR -pkanamiR kanamir -e "SELECT COUNT(*) c FROM users;" 2>&1',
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
