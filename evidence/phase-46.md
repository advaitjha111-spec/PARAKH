# Phase 46 · C++ second opinion

The local server used the real Sarvam API with a synthetic program and browser report. No student data was used. Both checks concerned signed integer division by three with input `-8`, predicted output `-3` and reported output `-2`.

| Check | Observed response |
| --- | --- |
| Local POST to `/api/cpp/ask` with review enabled | The 105B conversation retry explained truncation toward zero. Gemma 4 supported the answer. The API returned HTTP 200 with `guarded=false`. |
| Deliberately incorrect draft supplied to the tutor with a live Gemma 4 reviewer | The draft claimed rounding toward negative infinity and output `-3`. The reviewer withheld it. Only guidance appeared in the response, with `guarded=true`. |

These two checks exercise the review decision on one scenario. They do not measure general accuracy, browser compilation, or translation quality.

Run `node tests/cpp-tutor.cjs` with the review setting unset for deterministic checks using simulated providers. These cover accepted, disputed, uncertain, malformed and truncated replies, quota and timeout failures, duplicate requests, trace fallback and Hindi fallback translation.
