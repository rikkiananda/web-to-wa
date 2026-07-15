const { Client } = require('ssh2');

const REMOTE_DIR = '/www/wwwroot/kanami.web.id';
const APP_PORT = 8081;
const sudo = (cmd) => `echo 'rikki' | sudo -S ${cmd} 2>&1`;

function exec(conn, cmd) {
  return new Promise((resolve, reject) => {
    conn.exec(cmd, (err, stream) => {
      if (err) return reject(err);
      let stdout = '';
      let stderr = '';
      stream.on('data', (d) => (stdout += d));
      stream.stderr.on('data', (d) => (stderr += d));
      stream.on('close', (code) => resolve({ code, stdout, stderr }));
    });
  });
}

async function main() {
  const conn = new Client();
  await new Promise((resolve, reject) => {
    conn.on('ready', resolve).on('error', reject).connect({
      host: '192.168.1.12',
      port: 22,
      username: 'rikki',
      password: 'rikki',
      readyTimeout: 20000,
    });
  });

  let r;

  r = await exec(conn, `cat ${REMOTE_DIR}/.env`);
  console.log('=== .env ===\n', r.stdout);

  console.log('\n=== npm install as www ===');
  r = await exec(
    conn,
    sudo(`-u www bash -lc 'cd ${REMOTE_DIR} && npm install --production'`)
  );
  console.log(r.stdout.slice(-800) || r.stderr.slice(-800));

  console.log('\n=== seed admin ===');
  r = await exec(conn, sudo(`-u www bash -lc 'cd ${REMOTE_DIR} && node seeds/run_seed.js'`));
  console.log(r.stdout || r.stderr);

  console.log('\n=== restart app ===');
  r = await exec(
    conn,
    `${sudo('pkill -f "kanami.web.id/server.js"')} ; sleep 1 ; ${sudo(`-u www bash -lc 'cd ${REMOTE_DIR} && nohup node server.js > /tmp/kanami-app.log 2>&1 &'`)} ; sleep 5 ; curl -s http://127.0.0.1:${APP_PORT}/api/health ; echo ; curl -s http://127.0.0.1:8080/api/health ; echo`
  );
  console.log(r.stdout || r.stderr);

  r = await exec(conn, 'tail -30 /tmp/kanami-app.log 2>&1');
  console.log('\n=== app log ===\n', r.stdout);

  r = await exec(
    conn,
    `mysql -u kanamiR -pkanamiR kanamir -e "SELECT username, role FROM users;" 2>&1`
  );
  console.log('\n=== users ===\n', r.stdout);

  conn.end();
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
