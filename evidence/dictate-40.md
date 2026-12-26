# Phase 40 · Spoken questions and array replay

## Speech

The local TypeScript server used live Sarvam Dictate with short synthetic Bulbul samples. The API returned HTTP 200 and a non-degraded result for both WAV recordings.

| Field | Recognized draft |
| --- | --- |
| English question | Why is my array index still zero? |
| Hindi Viva | मैंने पहला मान लिया क्योंकि सभी number negative हैं। |

Chrome also recorded the English sample through MediaRecorder as WebM. The C++ question field received an editable draft and made no tutor request. This checks routing and recording with a simulated microphone. It does not measure human speaker accuracy. Both finished drafts matched the raw transcripts in this test. A separate browser fixture checked switching back to the raw wording when it differs.

Use `node --env-file=.env tests/dictate-live.cjs --live` from the project root with a server-side key. This uses Sarvam credits. The test reuses previously generated audio in the system temporary directory. Use `node tests/voice-controls.cjs` and `node tests/viva.cjs` for offline checks. Numeric fields and topic selection still use Saaras. A Dictate finishing failure uses the raw transcript when available. Service failures leave typing available.

## Playground

Use `node tests/cpp-trace.cjs` to check real Clang execution. Trace an initialized array and braced loop, choose the loop index in **Track on**, then step forward or back. The marker follows the recorded index. If the value leaves scope or the visible cells, the UI reports that condition instead of guessing a location. Reduced motion suppresses movement.

## Production baseline

Phase 39 commit 3fe0ca4 served the same cases.js bytes as the checkout. The hosted Chrome test covered a successful comparison, mismatch, runtime error, unchecked input, report download, replay, compilation failure and cancellation. An initial attempt clicked before the controller loaded. The next local revision disables the control until it is ready.
