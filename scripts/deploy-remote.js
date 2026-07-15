/**
 * Deploy bot_web to aaPanel server (Option B)
 * Usage: node scripts/deploy-remote.js
 */
const fs = require('fs');
const path = require('path');
const { Client } = require('ssh2');

const REMOTE = {
  host: '192.168.1.12',
  port: 22,
  username: 'rikki',
  password: 'rikki',
};

const REMOTE_DIR = '/www/wwwroot/kanami.web.id';
const LOCAL_DIR = path.join(__dirname, '..');

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'scripts',
  'wa-auth',
  'deploy_bundle.zip',
  'kanami-web-tiny.zip',
]);

const SKIP_FILES = new Set(['.env', '.user.ini', '.htaccess']);
const SKIP_UPLOAD = new Set(['deploy_bundle.zip', 'context.md', 'handover.md', 'user_access.md', 'grant_db.js']);

function collectFiles(dir, base = dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(base, full).replace(/\\/g, '/');
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      files.push(...collectFiles(full, base));
    } else if (!SKIP_FILES.has(entry.name) && !SKIP_UPLOAD.has(entry.name)) {
      files.push({ local: full, remote: `${REMOTE_DIR}/${rel}` });
    }
  }
  return files;
}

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

const REMOTE_STAGING = '/tmp/bot_web_deploy';

function uploadFile(sftp, localPath, remotePath) {
  return new Promise((resolve, reject) => {
    const parts = path.posix.dirname(remotePath).split('/').filter(Boolean);
    let current = '';
    const mkdirChain = parts.reduce((promise, part) => {
      current += `/${part}`;
      const dir = current;
      return promise.then(
        () =>
          new Promise((res) => {
            sftp.mkdir(dir, { mode: 0o755 }, () => res());
          })
      );
    }, Promise.resolve());

    mkdirChain
      .then(
        () =>
          new Promise((res, rej) => {
            sftp.fastPut(localPath, remotePath, (err) => (err ? rej(err) : res()));
          })
      )
      .then(resolve)
      .catch(reject);
  });
}

function connect() {
  return new Promise((resolve, reject) => {
    const conn = new Client();
    conn
      .on('ready', () => resolve(conn))
      .on('error', reject)
      .connect({ ...REMOTE, readyTimeout: 20000 });
  });
}

function getSftp(conn) {
  return new Promise((resolve, reject) => {
    conn.sftp((err, sftp) => (err ? reject(err) : resolve(sftp)));
  });
}

async function main() {
  console.log('Connecting to server...');
  const conn = await connect();
  let r;

  const APP_PORT = 8081;

  const envContent = `# Server
PORT=${APP_PORT}
NODE_ENV=production

# Database (local MySQL on aaPanel)
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=kanamiR
DB_PASS=kanamiR
DB_NAME=kanamir

# JWT
JWT_SECRET=kanami_recruitment_secret_2024_change_me
JWT_EXPIRES_IN=24h

# WhatsApp Bot
WA_GROUP_ID=120363422051659899@g.us
WA_AUTH_DIR=./wa-auth

# Frontend
BASE_URL=https://kanami.web.id
`;

  console.log('Updating .env on server...');
  r = await exec(
    conn,
    `cat > /tmp/kanami.env << 'ENVEOF'\n${envContent}ENVEOF && echo 'rikki' | sudo -S cp /tmp/kanami.env ${REMOTE_DIR}/.env && echo 'rikki' | sudo -S chown www:www ${REMOTE_DIR}/.env`
  );
  if (r.code !== 0) throw new Error(`env write failed: ${r.stderr || r.stdout}`);

  console.log('Uploading project files to staging...');
  await exec(conn, `rm -rf ${REMOTE_STAGING} && mkdir -p ${REMOTE_STAGING}`);
  const sftp = await getSftp(conn);
  const files = collectFiles(LOCAL_DIR);
  for (const f of files) {
    const stagingRemote = `${REMOTE_STAGING}/${path.relative(LOCAL_DIR, f.local).replace(/\\/g, '/')}`;
    process.stdout.write(`  ${path.relative(LOCAL_DIR, f.local)}\r`);
    await uploadFile(sftp, f.local, stagingRemote);
  }
  console.log(`\nUploaded ${files.length} files to staging.`);

  console.log('Syncing to web root...');
  r = await exec(
    conn,
    `echo 'rikki' | sudo -S rsync -a --exclude node_modules --exclude .env --exclude .user.ini ${REMOTE_STAGING}/ ${REMOTE_DIR}/`
  );
  if (r.code !== 0) throw new Error(`rsync failed: ${r.stderr || r.stdout}`);
  await exec(
    conn,
    `echo 'rikki' | sudo -S chown -R www:www ${REMOTE_DIR}/config ${REMOTE_DIR}/controllers ${REMOTE_DIR}/middlewares ${REMOTE_DIR}/migrations ${REMOTE_DIR}/models ${REMOTE_DIR}/public ${REMOTE_DIR}/routes ${REMOTE_DIR}/seeds ${REMOTE_DIR}/services ${REMOTE_DIR}/utils ${REMOTE_DIR}/server.js ${REMOTE_DIR}/package.json ${REMOTE_DIR}/.env 2>/dev/null || true`
  );

  console.log('Uploading wa-auth session...');
  const waAuthLocal = path.join(LOCAL_DIR, 'wa-auth');
  if (fs.existsSync(waAuthLocal)) {
    await exec(conn, `mkdir -p ${REMOTE_STAGING}/wa-auth`);
    const waFiles = fs.readdirSync(waAuthLocal).filter(
      (name) =>
        name === 'creds.json' ||
        name.startsWith('session-') ||
        name.startsWith('app-state-sync-') ||
        name.startsWith('pre-key-') ||
        name.startsWith('sender-key-') ||
        name.startsWith('device-list-')
    );
    for (const name of waFiles) {
      await uploadFile(sftp, path.join(waAuthLocal, name), `${REMOTE_STAGING}/wa-auth/${name}`);
    }
    await exec(
      conn,
      `echo 'rikki' | sudo -S mkdir -p ${REMOTE_DIR}/wa-auth && echo 'rikki' | sudo -S cp -r ${REMOTE_STAGING}/wa-auth/* ${REMOTE_DIR}/wa-auth/ 2>/dev/null; echo 'rikki' | sudo -S chown -R www:www ${REMOTE_DIR}/wa-auth`
    );
    console.log(`wa-auth uploaded (${waFiles.length} files).`);
  }

  console.log('Running migration...');
  r = await exec(
    conn,
    `mysql -u kanamiR -pkanamiR kanamir < ${REMOTE_DIR}/migrations/001_init_schema.sql 2>&1`
  );
  console.log(r.stdout || r.stderr);

  console.log('Installing dependencies...');
  r = await exec(conn, `cd ${REMOTE_DIR} && npm install --production 2>&1 | tail -5`);
  console.log(r.stdout);

  console.log('Seeding admin account...');
  r = await exec(conn, `cd ${REMOTE_DIR} && node seeds/run_seed.js 2>&1`);
  console.log(r.stdout || r.stderr);

  console.log('Fixing nginx proxy (8080 -> Node on 8081)...');
  r = await exec(
    conn,
    `echo 'rikki' | sudo -S sed -i 's|proxy_pass http://127.0.0.1:8080;|proxy_pass http://127.0.0.1:${APP_PORT};|' /www/server/panel/vhost/nginx/node_kanami.conf && echo 'rikki' | sudo -S nginx -t && echo 'rikki' | sudo -S nginx -s reload`
  );
  console.log(r.stdout || r.stderr);

  console.log('Restarting application...');
  r = await exec(
    conn,
    `echo 'rikki' | sudo -S pkill -f "${REMOTE_DIR}/server.js" 2>/dev/null; sleep 1; cd ${REMOTE_DIR} && echo 'rikki' | sudo -S -u www nohup node server.js > /tmp/kanami-app.log 2>&1 & sleep 4; curl -s http://127.0.0.1:${APP_PORT}/api/health 2>&1; echo; curl -s http://127.0.0.1:8080/api/health 2>&1 | head -3`
  );
  console.log('Health check:', r.stdout || r.stderr);

  r = await exec(conn, `tail -20 /tmp/kanami-app.log 2>&1`);
  console.log('\nApp log:\n', r.stdout);

  r = await exec(
    conn,
    `mysql -u kanamiR -pkanamiR kanamir -e "SHOW TABLES; SELECT username, role FROM users;" 2>&1`
  );
  console.log('\nDatabase:\n', r.stdout);

  conn.end();
  console.log('\nDeploy selesai.');
}

main().catch((err) => {
  console.error('Deploy failed:', err.message);
  process.exit(1);
});
