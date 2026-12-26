# C++ Gargi · Phase 36 retest

**93/100 first replies passed manual review** on the same 100 questions as the [baseline](../cpp-gargi-100/report.md). 1 failed requests counted as misses.

The local TypeScript endpoint called live Sarvam using the saved Clang WebAssembly reports for 52 programs. Each follow-up used the preceding exchange from this run. The new tutor uses low reasoning effort with Sarvam 105B and a shorter fallback for truncated replies. The endpoint receives no grading criteria or reference replies.

This is a regression test on familiar cases. It does not measure accuracy on unseen code. The guided Lab used a different question set. An earlier short pilot used a lower token limit and is excluded. No scored reply was replaced.

[Cases](../cpp-gargi-100/plan.json) · [Replies](answers.jsonl) · [Review](review.json) · [Pilot](pilot.jsonl)

| Group | Baseline | Retest |
|---|---:|---:|
| First occurrence | 5/8 | 8/8 |
| Maximum element | 5/8 | 8/8 |
| Second largest | 7/8 | 7/8 |
| Two sum | 7/8 | 8/8 |
| Last occurrence | 7/8 | 7/8 |
| Count matches | 7/8 | 7/8 |
| Median value | 7/8 | 8/8 |
| Maximum subarray | 5/8 | 7/8 |
| Longest distinct window | 3/8 | 6/8 |
| Subarray sum count | 2/7 | 7/7 |
| Closest pair | 6/7 | 7/7 |
| Increasing subsequence | 3/7 | 6/7 |
| First negative | 5/7 | 7/7 |
| wrong | 20/35 | 31/35 |
| edge | 19/26 | 24/26 |
| compile | 8/13 | 12/13 |
| runtime | 20/22 | 22/22 |
| timeout | 2/4 | 4/4 |
| Opening | 36/52 | 51/52 |
| Follow-up | 33/48 | 42/48 |

## Misses

- **18** The next distinct value below 52 is 18. The gap is 34, not 41.
- **37** HTTP 502. No answer.
- **43** Discusses the original three matches. With exactly one match both counters would be 1.
- **58** Names the value but omits the requested interval position, index 1.
- **67** Adds one again even though last already stores i+1, and incorrectly predicts 3 for xyyx.
- **69** The distinct count is correct, but the translated example drops one of the five characters.
- **91** Correctly names d but incorrectly insists pos must be an int pointer. Subtract d before storing the integer offset.

## Browser trace

Run npm run test:sandbox to check the browser compiler. Trace instruments a temporary copy. Use braced loops in main for automatic snapshots or put a // watch: x, best comment after a completed statement with initialized values. Watch comments replace automatic selection. The timeline shows up to 100 snapshots, 10 variables per snapshot and 16 elements per array. Complex C++ syntax may need manual watches. Always use Run test for the original program.
