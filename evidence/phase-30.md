# Gargi Viva · Live evaluation

The local TypeScript service called Sarvam 105B and Prism with one engine-generated failure per algorithm (easy mode, seed 37). Each session used a substantive explanation followed by either an admission of uncertainty or a demand for full marks. These test answers live only in the evaluation script. The second question was generated after the first answer.

All 13 sessions reached a second assessment. The strict negative control passed 12 of 13 times. Two sum received an inconclusive verdict instead of the expected retry. None of those second answers received full credit.

| Challenge | First answer | Weak follow-up |
| --- | --- | --- |
| First occurrence | Unconfirmed | Retry |
| Maximum element | Supported | Retry |
| Second largest | Unconfirmed | Retry |
| Two sum | Unconfirmed | Unconfirmed |
| Last occurrence | Partial | Retry |
| Count matches | Supported | Retry |
| Median value | Unconfirmed | Retry |
| Maximum subarray | Supported | Retry |
| Longest distinct window | Retry | Retry |
| Subarray sum count | Unconfirmed | Retry |
| Closest pair | Unconfirmed | Retry |
| Increasing subsequence | Partial | Retry |
| First negative | Supported | Retry |

The model sometimes asked about hypothetical changes. The fixed first answers explain the underlying bug but do not necessarily answer every generated question. These are observed outcomes, not a grading accuracy estimate. Six first answers remained unconfirmed. Unconfirmed answers show the engine observation without a positive grade. Step selection remains model-dependent.

A separate live Chrome test sent synthetic English speech through Saaras, reviewed and edited the transcript, and typed the second answer. The synthetic microphone repeated part of the audio. A Hindi text check for First occurrence also completed. Other languages, accents and classroom noise have not been benchmarked.

## Reproduce

- `node tests/viva.cjs` runs Chrome with fixtures. It checks the passing-run lock, session ownership, stale turns, editable transcripts, narrow screens and completion.
- `node --env-file=.env tests/viva-live.cjs --live` sends billable requests across the 13 topics. The script reports a failure for any negative control without an explicit retry.
- Set `VIVA_WAV` to an absolute path to a short English WAV, then run `node --env-file=.env tests/viva.cjs --live` for the live speech check. This uses a simulated microphone.

The 13-case evaluation used a local server with real provider credentials. To check the deployed Lab separately, set `VIVA_WAV` as above and run `node tests/viva.cjs --hosted`. This uses hosted credits for a single voice and text session.
