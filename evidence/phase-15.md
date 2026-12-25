# Phase 15 · Local backend setup

Start the connected Lab with `npm start` from the project root on Node 24 or newer. Open http://127.0.0.1:4173/lab in the same browser profile to keep the anonymous session. The default database is parakh.db. Keep the database and .env out of Git.

- GET /readyz checks whether the server can read the SQLite attempt table. It returns HTTP 200 when available or 503 on database failure. It creates no learner and makes no Sarvam request.
- GET /api/health establishes the browser session. The voice flag indicates key configuration only.
- Run `npm run test:backend` for the disposable SQLite restart, session isolation and unavailable-table tests. The full `npm test` suite also runs these checks.

## Local verification

The full suite passed. In Chrome the Lab submitted [2, 5, 5, 5, 8] with target 5, recorded a mismatch and returned the saved input via the same session after reload. Requests for /.env and /parakh.db returned 404. No paid provider calls were made.

The server listens on loopback. Public hosting, persistent hosted storage and HTTPS configuration remain separate work.
