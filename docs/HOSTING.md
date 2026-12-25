# Connected Lab hosting

Use Node.js 24 or newer. The frontend and API share one origin. Run a single instance backed by a writable persistent volume for SQLite. The existing static Pages site cannot run this server.

## Local development

Run `npm start` and open http://127.0.0.1:4173/lab. This mode uses the local .env file, listens only on loopback and retains the existing local provider settings. The daily hosted limit applies only to the hosted entry point.

## Hosted process

Configure the following variables in the host environment. Run `npm run start:hosted` behind an HTTPS proxy on a private network. This command binds all interfaces and does not load the developer .env file. Block direct public access to the process port. Redirect plain HTTP to HTTPS at the proxy, preserve the public Host and Origin headers and rate-limit requests there.

| Setting | Example or meaning |
| --- | --- |
| PARAKH_ORIGIN | https://lab.example.org with no trailing slash. Use the actual public HTTPS origin. |
| PARAKH_DB | /data/parakh.db on the mounted volume. Create the parent directory first. |
| PORT | Internal HTTP port, default 4173 |
| SARVAM_DAILY_CALLS | Default 0 disables hosted AI. A positive integer limits outbound calls across sessions per UTC day. |
| SARVAM_API_KEY | Server secret required only for a positive daily allowance. |

Health probes should send GET /readyz with the configured Host. A successful probe checks that SQLite can read the attempt table. It does not test model access. GET /api/health sets the anonymous session cookie. POST requests require the matching HTTPS Origin and session.

Provider calls are reserved in SQLite before sending. Failed calls also use the allowance. One tutor turn may require several calls. This is a request cap, not a currency limit. Keep backups of the volume and monitor disk usage. The current app has anonymous sessions only.

## Verification

Run `npm run test:backend`. The hosted tests simulate proxy headers over local HTTP, use disposable SQLite files and a mock provider, and verify that a one-call quota remains exhausted after restarting the server. No production TLS endpoint has been tested.
