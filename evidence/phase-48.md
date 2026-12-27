# PARAKH · Phase 48 local audit

Reviewed the Phase 48 working tree based on `873e37d` with Node 24 and Chrome on Windows. These scores are an engineering assessment. Sarvam judges determine the competition score.

## Verdict

**Hackathon demo · 8.7/10.** A student supplies a counterexample, compares execution traces and then explains the mismatch. Five challenges now let the student challenge a proposed fix. On the other eight, the same learning loop ends after one round.

**Production readiness · 7.2/10.** The core algorithm checks, session isolation and recovery have strong local evidence. The biggest remaining risks are an ephemeral server disk, dependence on external services, and the limits of heuristic checks on natural language and arbitrary C++.

| Area | Score | Evidence and limitation |
| --- | ---: | --- |
| Learning design | 9/10 | Independent expected result, replay and an oral assessment. Eight families have only one round. |
| Interaction | 8.5/10 | Mobile, keyboard, reduced motion, consent and playback tests passed in Chrome. Safari, Firefox and physical microphones were outside this run. |
| Guided algorithm correctness | 9/10 | 69,888 generated checks with zero generator failures and 11,532 small-domain cases. Coverage is limited to the supported input contracts. |
| Gargi and Viva safeguards | 7.5/10 | Direct outcome, step, arithmetic and position checks complement model review. Free-form claims can still be mistaken. |
| Recovery and storage | 7.5/10 | Tested stale sessions, isolated owners, retries and cache restarts with SQLite and embedded PostgreSQL. Replacing the local database ends short-lived sessions. |
| C++ playground | 8/10 | Compilation, input, trace, timeout and recovery tests passed. Instrumentation covers a subset of C++ and can change execution. |
| Maintainability | 7/10 | The repair registry and common quota path reduce duplication. Large UI files, positional lesson data and line-sensitive traces make changes harder to review. |

## What was tested

- **Quota.** Simulated Document AI runs with zero through three available reservations. A denied upload, poll or result fetch stopped before the outbound request. Long jobs can still hit the minute cap. No live provider calls were needed.
- **Recovery.** [Stability tests](../tests/stability48.cjs) reopen SQLite, check expiry and capacity, reject reused Viva tickets and clear browser cookies between rounds. The original guest input is judged again before restoring an unlock. A missing local counterexample requires repeating the first round.
- **Accounts.** [Database checks](../tests/persistence42.cjs) use the actual migration in disposable PGlite with simulated Google identity. Verified failed writes, duplicate imports, older attempts, logout, two browser sessions and a rollback. This does not exercise real OAuth, Neon networking or simultaneous production transactions.
- **Tutor.** [Claim tests](../tests/claims48.cjs) generated 14,447 pairs of true and false statements from 1,152 runs. Each paired assertion passed. These are controlled tests of explicit claims. No new live model accuracy percentage was measured.
- **Load.** The full review sent 600 local run requests at concurrency five using three array lengths. No timeouts or rejected requests occurred. The test uses local SQLite and excludes provider latency.
- **Media.** Chrome played the 13 published Hindi tracks. The other 117 language combinations used simulated translation and audio. No new dubbing jobs ran.

## Reproduce

Install dependencies with `npm ci --include=dev --ignore-scripts` and use Chrome with Node 24. Run `npm run review` for the full local suite or `npm run test:stability` for focused checks. No credentials are required for these tests. The full review passed before the last guest-reservation change. The affected backend, browser, load and stability tests were rerun after that change.

## Release checks still needed

1. Verify Google sign-in, a cross-device save and a restarted Render instance against the intended hosted database.
2. Run a fresh blind evaluation of Gargi and Viva with live voices, including false claims, uncertain answers and mixed languages. Grade the factual quality of whole replies separately from the mechanical claim tests.
3. Monitor quota exhaustion and delayed document jobs. Before a larger rollout, test the expected number of concurrent learners, restore a backup in staging and verify the data-retention policy for student text.
