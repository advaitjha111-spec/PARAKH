# Phase 41 · C++ trace narration

Choose **Try example → Trace → Next**, select a language and choose **Listen to step**. The second snapshot shows the index moving to 1 and the sum falling from 3 to 1 after adding −2. The trace uses recorded values. Auto markers use simple direct array subscripts and recognize a midpoint written as (low + high) / 2 or (low + high) >> 1 when the watched integers agree. Use the manual index control for other expressions.

## Verification

Chrome played the second snapshot through a local TypeScript server using live Mayura and Bulbul calls. Pause, resume and stop passed for Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi and Odia. The captions retained the signed value and watched variable names. This covers one sample per language and does not rate pronunciation or linguistic quality.

- Run `node tests/trace41.cjs` for a separate binary search with custom identifiers, layout checks at widths 320, 390 and 1020, and cancellation on a step change.
- Run `node --env-file=.env tests/trace41-live.cjs --live` for the paid ten-language check. The test pauses between batches to respect the session limit.

Only selecting voice sends the summary, including variable names and values. Changing steps cancels playback. A request that already reached a provider can still count toward usage. Up to eight clips are kept in memory and cleared on program changes.
