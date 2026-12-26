# Phase 31 · Accounts and progress

The local connected Lab used an external Google web client and live Neon PostgreSQL. Google issued a credential that the server accepted. After the restart, Neon still held one active Google-backed session. No test attempts were added to that profile.

## Checks

- The Google button loaded at localhost on a 390-pixel browser. A forged token, reused nonce and cross-origin sign-in were rejected. Guest attempts succeeded without a reachable account database.
- Two synthetic identities used separate browser contexts with the live Neon database. Only the test harness injects a Google verifier and Viva replies. The server restarted with empty SQLite, then recovered the saved run, second-round eligibility and two Viva ratings.
- A second session for the same student resumed the next round. A different student could neither retrieve the run nor start its Viva. Logout returned to guest mode. Requests with stale account headers failed.
- The two synthetic accounts and their dependent records were removed. The real Google profile was used for sign-in only.

## Reproduction

Run `node tests/auth.cjs` for the offline checks. For the integration test use a disposable database with the migration applied and run `node --env-file=.env tests/accounts.cjs --neon`. Set DATABASE_URL for the application role. An optional MIGRATE_URL in the test environment lets the test remove its own two synthetic accounts. Keep owner credentials out of the application environment.

## Limits

These checks cover the local application with real Google and Neon services. Render requires the Phase 31 code, the production JavaScript origin registered with Google and server settings GOOGLE_CLIENT_ID and DATABASE_URL. The hosted quota database uses a separate variable. The static demo continues to use guest mode. Account history refreshes on reload. Session expiry and sign-out leave saved progress in place.
