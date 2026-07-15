const { Client } = require('ssh2');
const sudo = (cmd) => `echo 'rikki' | sudo -S ${cmd} 2>&1`;
const commands = [
  sudo('cat /www/server/panel/vhost/nginx/node_kanami.conf'),
  sudo('cat /www/server/panel/vhost/rewrite/node_kanami.conf'),
];

const conn = new Client();
conn.on('ready', () => {
  conn.exec(commands.join(' ; echo "===" ; '), (err, stream) => {
    let out = '';
    stream.on('data', (d) => (out += d));
    stream.stderr.on('data', (d) => (out += d));
    stream.on('close', () => { console.log(out); conn.end(); });
  });
}).connect({ host: '192.168.1.12', port: 22, username: 'rikki', password: 'rikki', readyTimeout: 20000 });
