# Phase 52 · Viva and rate-limit checks

## Failure and fix

A local replay with Sarvam returned a SUPPORTED probability of 0.848 and a confidence of 0.696. Both are consistent. The old verifier expected nearly equal numbers and withheld credit. [Prism's choice scoring](https://docs.sarvam.ai/api/token-factory/models/sarvam-prism) rescales the top probability relative to chance. For two choices the confidence is twice the top probability minus one.

- Proposed full credit needs a consistent decision at or above 0.80 probability. Contradictions, malformed scores and uncertain decisions cannot grant full credit. The independent classifier gets the lesson report alongside the run.
- Partial credit requires a quote from this answer. A matching quote checks attribution, not whether the quoted reasoning is correct.
- An invalid or hypothetical question can be replaced using the observed step, line or outcome without discarding a valid assessment. A quota error or timeout during independent review leaves the ticket reusable within its normal lifetime.

## Limits

The API admits up to ten AI actions per learner and thirty across the process in a rolling minute. Hosted provider calls are measured separately. Each learner can spend a burst of sixteen calls, refilling at ten per minute, with ceilings of sixteen per learner and thirty in total per rolling minute. PostgreSQL still reserves the daily allowance for each metered request. The in-memory limits reset on process restart. The database limit does not.

When available, Retry-After gives the delay in seconds. A daily denial indicates the next UTC reset. Neither retrying nor changing routes increases the shared daily allowance.

## How to check

- Run `npm run review` with Node 24 and Chrome. [Boundary tests](../tests/reliability52.cjs) use a controlled clock, malformed and disputed grades, a failed verification followed by a retry, and a simulated exhausted daily quota.
- [Hosted checks](../tests/hosted.cjs) exercise six reviewed C++ submissions and count twelve provider reservations. [Burst checks](../tests/review45.cjs) verify sixteen provider calls and rejection of the next attempt.
- The following opt-in checks use metered calls. With a local server key, run `node --env-file=.env tests/viva-live.cjs --live`. Each case supplies one explanation and a deliberately unhelpful follow-up. The follow-up is expected to receive retry. The first answers are fixed test fixtures, and the questions vary. This is a regression check, not a general accuracy benchmark.
- For browser checks with synthetic WAV inputs, use `tests/viva.cjs --hosted` with VIVA_WAV and `tests/voice34.cjs --live --hosted` with QUESTION_WAV, both via Node. Check the actual feedback as well as completion.

## Local observations on December 28

The first diagnostic reproduced the old unconfirmed result for both First occurrence and Maximum element. After calibration and attribution checks, the local server completed all 13 two-turn fixtures with live Sarvam calls. Eight initial explanations received full credit, four got retry and one was unconfirmed. All 13 deliberately weak follow-ups received retry. The fixed first answers do not always address the dynamically generated question. Some plausible explanations were rejected, so these counts should not be interpreted as grading accuracy.

The subarray-count fixture exposed an incorrect explanation of a rejection. After a display safeguard, another live run of that fixture showed the actual change in total at step 9. Feedback for retry, partial and unconfirmed grades now comes from recorded state. The grading criteria did not change in that display fix.

A local browser with synthetic microphone input completed three consecutive tutor turns with playback and a two-turn graded Viva. The daily allowance was not raised.
