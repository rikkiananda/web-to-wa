# Project Handover for kanami.web.id

## Project Overview
- Project: Video Editing Community Recruitment System
- Platform: Node.js + Express.js + MySQL + WhatsApp Bot (Baileys)
- Deployment target: aaPanel on 192.168.1.12, domain `kanami.web.id`

## Current Status
- Project repository exists at `D:\project\bot_web`.
- `node server.js` runs successfully locally and responds on `http://localhost:8080/api/health`.
- WhatsApp bot server starts, but pairing flow is not yet stable.
- The app cannot connect to MySQL locally because no MySQL service is reachable on `127.0.0.1:3307` or `127.0.0.1:3306`.

## Environment/Config
- `.env` currently contains:
  - `DB_HOST=127.0.0.1`
  - `DB_PORT=3307`
  - `DB_USER=kanamir`
  - `DB_PASS=kanamiR`
  - `DB_NAME=kanamir`
  - `WA_GROUP_ID=120363422051659899@g.us`
  - `WA_AUTH_DIR=./wa-auth`
  - `PORT=8080`
  - `NODE_ENV=development`

## Known Issues
1. `Database connection failed. Please configure MySQL and run the migrations first.`
   - Root cause: local MySQL not reachable on expected port.
2. WhatsApp pairing is producing QR codes but the current config may still need stable pairing and environment access.
3. Nginx `400 Bad Request` previously occurred when accessing QR through domain, likely due to large headers/cookies from proxy.

## What has been done
- Created `deploy_bundle.zip` with deployment files.
- Added `.env.example`.
- Confirmed local server can run and respond on port 8080.
- Identified database connection issue by testing MySQL reachability.
- Confirmed SSH connection to server requires interactive password and cannot be automated from this environment.

## Recommended Next Steps
### If continuing locally
1. Start an SSH tunnel from local machine to aaPanel MySQL:
   ```bash
   ssh -L 3307:127.0.0.1:3306 rikki@192.168.1.12
   ```
2. Keep that SSH session open.
3. Run app locally with `.env` connecting to `127.0.0.1:3307`.
4. Run migrations if database is available.

### If deploying to server directly
1. SSH to `rikki@192.168.1.12`.
2. Ensure MySQL is running on the server and accessible via local port 3306.
3. Update `.env` on server to use local MySQL:
   ```env
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=kanamir
   DB_PASS=kanamiR
   DB_NAME=kanamir
   ```
4. Run `npm install` and start app with `node server.js` or PM2.
5. Use `http://localhost:8080/api/bot/qr` or the server's IP URL to scan WhatsApp QR.

## Files of interest
- `server.js`
- `config/database.js`
- `config/whatsapp.js`
- `routes/bot.routes.js`
- `services/entry.service.js`
- `services/whatsapp.service.js`
- `public/entry/index.html`
- `migrations/001_init_schema.sql`
- `.env`
- `.env.example`
- `deploy_bundle.zip`

## Notes for the next AI / engineer
- This workspace is on Windows at `D:\project\bot_web`.
- The current app is in a partly configured state: server starts, but database and WhatsApp pairing both need environmental fixes.
- The MySQL details from aaPanel are known:
  - Database name: `kanamir`
  - Password: `kanamiR`
  - Access method: likely local to aaPanel or via SSH tunnel.
- The WhatsApp pairing should use a separate device to scan QR, and the QR endpoint should preferably be accessed via IP or local URL during setup.

## Advice
- Avoid using `sudo` to start the Node app unless required; it can make auth files root-owned.
- Use direct IP/port testing first before configuring domain/Nginx.
- If using aaPanel Node manager, set app root to the project folder and entry file to `server.js`.
