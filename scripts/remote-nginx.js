const { Client } = require('ssh2');
const sudo = (cmd) => `echo 'rikki' | sudo -S ${cmd} 2>&1`;
const commands = [
  sudo('find /www/server/panel/vhost -name "*kanami*" -type f'),
  sudo('cat /www/server/panel/vhost/nginx/kanami.web.id.conf 2>/dev/null || cat /www/server/panel/vhost/nginx/node_kanami*.conf 2>/dev/null'),
  'ss -tlnp | grep -E "8080|8081|8082"',
  sudo('grep -r "8080" /www/server/panel/vhost/nginx/ 2>/dev/null | grep kanami'),
];

conn = new Client();
conn.on('ready', () => {
  conn.exec(commands.join(' ; echo "===" ; '), (err, stream) => {
    let out = '';
    stream.on('data', (d) => (out += d));
    stream.stderr.on('data', (d) => (out += d));
    stream.on('close', () => { console.log(out); conn.end(); });
  });
}).connect({ host: '192.168.1.12', port: 22, username: 'rikki', password: 'rikki', readyTimeout: 20000 });
