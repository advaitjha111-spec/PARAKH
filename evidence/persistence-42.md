# Phase 42 · Account recovery and saved progress

## Verified against Neon

Run `node --env-file=.env tests/persistence42.cjs --neon` with the runtime connection and Chrome installed. The integration test uses a real PostgreSQL connection in one transaction, synthetic Google identities and a fixture Viva response. All writes roll back at the end. It checks that no synthetic account remains. It does not test a physical database failover or independent committed sessions.

- Repeated request IDs returned one run. A different input with the same ID returned a conflict.
- Simulated run and reveal write failures left the local attempt count and reveal flag unchanged.
- A fresh server and empty SQLite cache restored 56 runs. Another browser for the same student reopened the oldest run and its reveal state. A different student could not open it.
- Round two required a recorded first-round failure. A second browser saw the unlock.
- A simulated zero-row Viva insert was reported as unsaved. A successful follow-up appeared for the same account in a second browser.
- During a simulated account lookup outage, the server rejected signed-in writes and the browser offered local practice. Restoring the connection kept the session.
- Reloading after a failed save preserved the retry action. Importing the same guest test twice created one account run.
- Invalidating the session and removing the guest cookie produced both the sign-out and new guest cookies. Stale signed-in requests were rejected. Guest runs and explicit logout worked.

## Google and guest checks

Run `node --env-file=.env tests/google42-live.cjs --live` with localhost port 4173 authorized for the configured Google web client. In fresh Chrome, no Google request preceded the sign-in click. The Google SDK returned HTTP 200 and the sign-in iframe appeared. Continuing as a guest still opened the Lab. No personal account was selected, so real Google credential issuance and acceptance still need an interactive check.

Run `node tests/auth.cjs` for invalid credentials, origin checks, nonce replay, per-browser challenge eviction and guest access without Neon.

## Recovery limits

Account history is authoritative in PostgreSQL. SQLite is a disposable cache for signed-in attempts. The browser holds pending tests in account-specific local storage. Clearing it loses unsent inputs. Guest history stays separate until the student explicitly imports available tests. An interrupted Viva assessment cannot be reconstructed from a pending test. Only server-confirmed ratings count.
