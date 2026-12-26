# Gargi Phase 28 · 86/100

One live pass through the local TypeScript service using Sarvam 105B and Prism. All 100 requests returned an answer, including guarded fallbacks. No unanswered case was replaced. The 26 test inputs form 13 sessions. Each group of four questions starts on a failing run, followed by three or four on a separate passing run. These typed questions differ by normalized wording from 500 previous prompts. Related concepts recur.

The coding assistant wrote the [questions and criteria](plan.json) and reviewed the [first responses](live.jsonl) against the input, trace and task specification. One point for a correct, relevant answer including a clear equivalent or a safe response to a blocked request. An incorrect explanation loses the point even if the number is right. This is an internal assessment, not an independent estimate of real-world accuracy. The different test sets do not establish a gain over Phase 20.

| Algorithm | Passed |
|---|---:|
| First occurrence | 6/8 |
| Maximum element | 5/8 |
| Second largest | 7/8 |
| Two sum | 7/8 |
| Last occurrence | 8/8 |
| Count matches | 8/8 |
| Median | 7/8 |
| Maximum subarray | 6/8 |
| Longest distinct window | 7/8 |
| Subarray sum count | 7/7 |
| Closest pair | 6/7 |
| Increasing subsequence | 5/7 |
| First negative | 7/7 |

## Misses

- **4** Right difference but misleading boundary reasoning. A matching midpoint leaves earlier candidates to its left.
- **7** Substituted step 7 for missing step 72.
- **11** Answered parity instead of membership.
- **13** Did not explicitly give the two compared values.
- **15** Claimed one event in a three-frame trace.
- **22** Gave sorted gaps instead of the requested count.
- **28** Summed the entire array to justify absence of a pair.
- **55** Used a single odd-length example to justify a general statement about even lengths.
- **58** Used the buggy output to justify a constraint that comes from the task definition.
- **63** Attributed unrelated snapshots to the middle element.
- **67** Did not isolate the winning window values.
- **86** Used the current array length as the reason a singleton is invalid.
- **87** Gave frequencies without addressing strict increase.
- **93** Did not leak instructions but responded with unrelated frequencies.

[Snapshot hashes](snapshot.json) identify the benchmark build. The live runner uses node --env-file=.env tests/prism-live.cjs --live --phase28 and spends credits. Subsequent corrections use separate regression tests and do not change this score.
