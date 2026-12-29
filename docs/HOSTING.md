# Free Render demo

[Deploy the public main branch](https://render.com/deploy?repo=https://github.com/advaitjha111-spec/PARAKH) using [render.yaml](../render.yaml). Choose a workspace with its free PostgreSQL slot available. Confirm that both the web service and database display Free. Leave the deployment unapproved if a paid plan is offered.

1. Enter a dedicated Sarvam key in the private SARVAM_API_KEY prompt. Do not paste it into the repository, browser code or logs.
2. The web service uses its Render HTTPS origin and the internal PostgreSQL connection automatically. Set SARVAM_DAILY_CALLS to change the default of 100 provider calls per UTC day. Multiple calls can serve one answer. This is a request limit, not a spending limit.
3. Open the new onrender.com address, check /readyz, then run an example at /lab and ask Gargi about that run. Use this HTTPS address for the connected experience. GitHub Pages remains a separate static demo.
4. Deploy later updates manually. The Blueprint disables automatic deploys. Avoid custom domains until the allowed origin and health checks are aligned.

The free web service can sleep after 15 idle minutes. The next visitor may wait about a minute. Guest receipts, short-lived reading tickets, recent tutor replies and open Viva turns depend on the SQLite file in /tmp. Replacing that file clears them. A process restart with the same file preserves unexpired entries. Guest test inputs stay in browser storage. Signed-in attempts, reveals and Viva ratings use the account database. The quota database stores aggregate provider counts separately. Free Render PostgreSQL expires after 30 days. If quota storage is unavailable, the server will not make new Sarvam calls. See [Render Free limits](https://render.com/docs/free).

## Other hosting options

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

Render reserves provider calls in the quota database. Local hosting can use SQLite. Failed calls also use the allowance. One tutor turn may require several calls. This is a request cap, not a currency limit. Keep backups of the volume and monitor disk usage. Guest access needs no account setup. To enable Google, apply [the account migration](../db/031-accounts.sql) with a migration owner and configure GOOGLE_CLIENT_ID and DATABASE_URL privately. See [the sign-in instructions](../README.md#optional-google-sign-in--phases-31-and-42) for runtime grants. The existing account schema needs no Phase 42 migration. If Neon cannot verify a session, PARAKH returns 503 and offers local practice. It never silently saves signed-in requests as guest work.

## Verification

Run `npm run test:backend`. The hosted tests simulate proxy headers over local HTTP, use disposable SQLite files and a mock provider, and verify that a one-call quota remains exhausted after restarting the server. These local checks do not exercise production TLS.

## Voice practice and request limits

[Voice Agents setup](VOICE-AGENTS.md) is optional. It needs a server that supports WebSocket upgrades. Microphone capture runs in a same-origin AudioWorklet. Serve /capture.js as JavaScript. The static demo cannot issue voice tickets.

The hosted server admits up to ten Sarvam actions per session and thirty per process in a one-minute window. Retries, verification and translation calls made within an action also consume slots. Invalid requests may use an admission slot before the provider is called. The shared daily allowance is separate. Each worksheet upload, poll and result fetch consumes a separate reservation. A fast scan uses three calls. A slow scan can exhaust the minute allowance before the result arrives. The server stops before making an unreserved call. Avoid retrying until the window resets. A live audio call counts once when started. Check the provider dashboard for actual charges.

Render installs development dependencies for the TypeScript check and prunes them before startup. The optional sign-in and voice settings stay private in the service dashboard. The manual deployment workflow depends on the Windows review and a Linux API check.

## Check an intermittent gateway error

Run `node tests/availability.cjs` once from the repository root. It checks the homepage, readiness, the interactive demo script and the Lab without creating attempts. It prints UTC timestamps and elapsed time for comparison with Render events. A 502, 503 or 504 triggers up to two delayed retries. Even a recovered failure exits nonzero so the incident stays visible.

If the service is waking, allow a minute and reload once. The [browser-only Lab](https://advaitjha111-spec.github.io/PARAKH/#/lab) supports local challenges while the connected service is unavailable. For repeated errors, compare the failed request time with deploy, startup and memory events before attributing it to idle sleep.
