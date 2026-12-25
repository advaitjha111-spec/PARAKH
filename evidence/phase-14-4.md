# Gargi verification · Phase 14.4

**86 of 100 new questions passed.** The 90% target was missed by four answers. This was a manual evaluation of typed tutoring, with 27 attempts spanning all 13 tasks. It did not exercise microphone recognition or audio playback.

[Filter the replies](gargi-144/report.html) · [Read the scoring notes](gargi-144/report.md) · [Frozen questions and criteria](gargi-144/plan.json) · [Original responses](gargi-144/live.jsonl)

## Changes

The assistant distinguishes input statistics from output differences. The reviewer returns short verdicts for supported, incorrect, incomplete or disallowed content. Rejected drafts can be regenerated once. On the English factual fallback path, Sarvam may choose up to two identifiers from observations computed for the active attempt. The server validates these IDs and constructs the text itself. Other fallback paths retain local safeguards.

## Findings

- 99 displayed responses came from generated text. Of those, 86 passed. The single observation-selection fallback listed adjacent gaps without naming the maximum. This sample is too small to establish fallback accuracy.
- No service failures occurred in 219 provider requests during the scored run. The provider reported 196,977 input and 3,039 output tokens.
- The previous benchmark used other questions. The two scores are descriptive. This run cannot isolate the effect of the verifier changes.
- The most useful next checks concern conflicting yes/no answers, unsupported step references, comparisons and distinguishing an index from its stored value. Cases 34, 52, 75, 79, 89 and 98 illustrate these issues.

## Reproduction

The local suite runs with `npm test`. It includes tests for invalid identifiers, contradictory review labels, arithmetic scope and 5,824 generated evidence checks. Separate UI and fault checks passed. A future live rerun with `node tests/tutor-live.cjs --phase144 --live` consumes credits and writes a fresh results directory. It will reuse these questions and should be classified as regression testing. The application does not load the evaluation plan or review labels.
