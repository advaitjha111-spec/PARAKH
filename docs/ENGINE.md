# Engine and API

## Input and outcome

Use integer arrays of length 1–20 with magnitudes up to 10,000. Targeted tasks require an integer target in the same range. IDs 0 and 4 require nondecreasing arrays. ID 2 needs two distinct values and ID 10 needs two entries. IDs are zero-based. Tasks 0, 1, 3, 9 and 12 support a second round. The repair registry in `web/engine.js` drives the Lab, hints, replay, progress and judge. Each attempt runs against the same independent oracle. Output equality is exact on numbers or booleans. Median halves are exactly representable in this domain.

|ID|Family and deliberate fault|Independent check|Example that fails|
|---|---|---|---|
|0|Binary search returns on equality. Round two rejects saved index zero.|First index scan|[2,5,5,5,8] t=5 then [5,5,8] t=5|
|1|Maximum begins at zero. Round two skips the tail.|Math.max|[-4,-2] then [1,3]|
|2|Second largest counts duplicates|Distinct descending sort|[1,2,2]|
|3|Complement can reuse the current index. Round two excludes equal values at distinct positions.|Enumerate only pairs i < j|[5] t=10 then [5,5] t=10|
|4|Last match skips final candidate|lastIndexOf|[5] t=5|
|5|Frequency skips position zero|Count all matching entries|[5] t=5|
|6|Median uses the upper middle|Mean of both center indices|[1,2]|
|7|Maximum subarray admits empty sums|Enumerate nonempty intervals|[-1]|
|8|Distinct window moves left backward|Enumerate distinct intervals|[1,2,2,1]|
|9|Prefix sum set loses multiplicity. Round two includes empty intervals.|Count intervals by actual sum|[0,5] t=5 then [2,-2] t=0|
|10|Smallest gap misses final pair|All unordered absolute differences|[1,8,9]|
|11|LIS accepts equal neighbors|Quadratic strict subsequence DP|[1,1]|
|12|First negative skips the final element. Repair loses index zero in multi-value arrays.|findIndex below zero|[0,-1] then [-1,0]|

## Event model

Functions call record(line, variables, message, array) after selected operations. runCase derives display lines from unminified function source and appends a terminal return event. Keep source formatting stable until a build-time source map replaces this mechanism. Each snapshot uses its own recorder. The Lab retains the active trace for display.

The shared scrubber uses event ordinal k, holds a completed side at its last frame and highlights the first unequal observed state. Compare arrays, sorted variable entries and terminal return presence/value. Ignore line number differences and prose. In First occurrence the two sides observe equal boundaries and midpoint until the candidate returns while the correction saves a match. In Maximum an initial negative element exposes the different initial best immediately. A state difference may disappear on a later step. Only the final output determines failure. Different strategies may expose different locals early. Use explicit shared semantic event IDs for future unrelated implementations.

The reduction loop greedily drops one element, keeps valid inputs that still fail, then restarts. It preserves ordering. The result is deletion-minimal under that operation and may differ from a globally shortest case. Brute interval oracles use O(n³) work including copying. Their small domain is intentional. Do not raise the size limit without new cost and latency tests.

## Generator

inferTopic resolves a family. A 32-bit LCG with multiplier 1664525 and increment 1013904223 produces reproducible cases. It mixes lengths, repeated targets, negatives, short alphabets and boundary placements. Distinct valid pools have 64, 128 or 256 entries. Sample lengths are 3–5, 6–10 or 11–20. The pool can also include smaller or larger edge cases. Difficulty changes the tested set and hint policy. It does not measure classroom difficulty.

Reject reference disagreement, missing passing samples, missing witnesses and failed replay. Return three passing samples and the shortest witness found in this finite pool. Never call the check a proof of correctness. For independent generation beyond the catalog request a constrained specification, compile only approved operators and re-run the gate on fresh hidden seeds. Keep oracle logic outside model control.

## Loopback API

Run npm start. Use JSON requests except for audio. There is no public authentication in this build.

|Route|Body or query|Response|
|---|---|---|
|GET /api/health|none|version and whether a key is configured|
|POST /api/runs|{"task":1,"array":[-4,-2],"round":1}|id, expected, returned, fail, bug and on failure ref and divergence|
|POST /api/reveal|{"id":"saved UUID"}|Recompute and disclose both traces, mark revealed|
|GET /api/history|none|Newest 50 run IDs and metadata|
|POST /api/generate|{"topic":"Two sum","mode":1,"seed":72}|task, mode, target, seed, samples, checked, failures, revision|
|POST /api/topic|{"topic":"pair of numbers"}|Confirmed range 0–12 or rejection|
|POST /api/speech?lang=hi-IN|Raw audio with browser MIME type|transcript|
|POST /api/tutor|Saved run id, question, language and 1-based step|Explanation or selected observation with replyId|
|POST /api/replay|{"replyId":"recent reply UUID"}|Base64 WAV for that session’s reply|

For a targeted run add "target":5 to the JSON. GET health to obtain a 30-day HttpOnly session cookie before POST. Send revision 3.0.0 and a unique requestId for retry protection on runs. A successful counterexample unlocks round two where supported. GET /api/history/{id} returns owned input for replay. The generated witness stays private on the server. Local creator mode computes its own witness. Server reveal checks ownership. Unsupported topics receive 422, malformed inputs 400, missing provider configuration 503, quota 429, timeout 504 and other provider failures 502.

## Storage in this release

The [account migration](../db/031-accounts.sql) defines durable student, session, run and Viva tables. Guest history and the run cache use [SQLite](../server/store.cts). A first visit reserves a random cookie. Only a subsequent POST with that cookie creates a guest learner. The server retains up to 2,048 unused reservations. Active sessions are separate. If a guest loses the server session, the browser can resubmit a locally available counterexample before retrying a second-round save. The server judges both attempts.

[Temporary data](../server/temporary.cts) includes owner-scoped tutor replies, reading text and unfinished Viva exchanges. The server checks expiry on each read and prunes old entries periodically. Limits are 200 replies, 256 readings and 512 Viva exchanges per database. Concurrent operations and microphone streams remain process-local.

## Possible future schema

- learner(id, locale, created_at, deletion_at)
- challenge_version(id, family, seed, version, statement, constraints, mutation_id, oracle_version, state)
- attempt(id, learner_id, challenge_version_id, round, request_key, payload, outcome, expected, returned, trace_ref, created_at), unique on learner_id and request_key
- progress(learner_id, challenge_version_id, highest_round, solved_at, version), composite primary key
- reveal(attempt_id, learner_id, created_at), unique on attempt and learner
- verification_job(id, challenge_version_id, status, lease_until, attempts, checked, reject_reason, receipt_ref)
- outbox(id, event_type, aggregate_id, created_at, delivered_at)

Use foreign keys, tenant ownership checks, an index on learner and descending creation time and optimistic concurrency on progress. Archive algorithm versions for replay. Test migration and rollback against a disposable copy.

## Browser C++ and live Viva

The thirteen guided challenges supply server-verifiable traces. [Voice practice](VOICE-AGENTS.md) derives its questions from a saved failed run. It does not award a grade or alter the solved count.

C++ runs separately in the browser. Its snapshots and output are student-provided observations, never evidence for an official score. A manual `// watch: a[i], best` records the array, index and best at a statement. Initialize the whole array first. The tracer does not evaluate arbitrary index expressions or prove that memory was initialized. Wrap complex branches in braces. Each trace supports up to 240 instrumentation sites, 100 recorded steps, ten variables per site and the first sixteen elements of an array.

C++ playback accepts a server-issued reply ticket, a trace description in the engine's numeric grammar, or a known run status with numeric output. Free-form program text is not read aloud. Tickets expire after fifteen minutes or earlier if the shared 256-entry cache fills or the SQLite file is replaced. A failed Hindi translation leaves the English reply available.
