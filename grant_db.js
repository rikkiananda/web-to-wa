const mysql = require('mysql2/promise');

async function run() {
  // Try common root passwords
  const rootPasswords = ['kanamiR', 'rikki', '', 'root'];
  let conn = null;

  for (const pass of rootPasswords) {
    try {
      console.log(`Trying root with password: "${pass || '(empty)'}"`);
      conn = await mysql.createConnection({
        host: '127.0.0.1', port: 3307,
        user: 'root', password: pass,
        connectTimeout: 8000
      });
      console.log(`Root connected with password: "${pass || '(empty)'}"`);
      break;
    } catch (e) {
      console.log(`  Failed: ${e.message}`);
      conn = null;
    }
  }

  if (!conn) {
    console.error('\nCould not connect as root. Trying to fix kanamir user directly...');
    // Try connecting as kanamir to localhost (might work from tunnel)
    try {
      conn = await mysql.createConnection({
        host: '127.0.0.1', port: 3307,
        user: 'kanamir', password: 'kanamiR',
        database: 'kanamir', connectTimeout: 8000,
        // Force local auth
      });
      const [rows] = await conn.query('SELECT VERSION() as v');
      console.log('kanamir connected! MySQL:', rows[0].v);
      await conn.end();
      return;
    } catch (e2) {
      console.error('Also failed as kanamir:', e2.message);
      process.exit(1);
    }
  }

  try {
    // Grant remote access to kanamir
    await conn.query(`GRANT ALL PRIVILEGES ON kanamir.* TO 'kanamir'@'%' IDENTIFIED BY 'kanamiR'`);
    await conn.query('FLUSH PRIVILEGES');
    console.log('Privileges granted to kanamir@%');
  } catch (e) {
    console.log('Grant with IDENTIFIED BY failed, trying alternative...');
    try {
      // MySQL 8 syntax
      await conn.query(`CREATE USER IF NOT EXISTS 'kanamir'@'%' IDENTIFIED BY 'kanamiR'`);
      await conn.query(`GRANT ALL PRIVILEGES ON kanamir.* TO 'kanamir'@'%'`);
      await conn.query('FLUSH PRIVILEGES');
      console.log('Done with MySQL 8 syntax');
    } catch (e2) {
      console.error('Still failed:', e2.message);
    }
  }

  await conn.end();

  // Test kanamir connection now
  console.log('\nTesting kanamir connection...');
  const testConn = await mysql.createConnection({
    host: '127.0.0.1', port: 3307,
    user: 'kanamir', password: 'kanamiR',
    database: 'kanamir', connectTimeout: 8000
  });
  const [rows] = await testConn.query('SELECT VERSION() as v, NOW() as t');
  console.log('SUCCESS! MySQL:', rows[0].v, '| Server time:', rows[0].t);
  await testConn.end();
}

run().catch(e => { console.error('FATAL:', e.message); process.exit(1); });
