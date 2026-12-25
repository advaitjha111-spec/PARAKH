# Phase 14.3 · Tutor evidence and review

[Compare previous and current replies](gargi-143-replay/report.html) · [Read the grading notes](gargi-143-replay/report.md)

The tutor now derives facts from the current input and recorded execution. It can distinguish a valid mathematical pair from the pair the code inspected, compare an input frequency with the loop's count, and identify repeated values inside the final window. The supporting module enumerates nonempty intervals on arrays bounded by the engine. It passes summaries to Sarvam for factual questions. Hints, support requests and requests classified as outside the current attempt do not receive that expanded evidence.

The server checks some explicit numeric comparisons and index claims before accepting a reply. Other explanations still depend on model review. A blocked answer can fall back to a summary derived from the input. These summaries can miss the question, so the report scores the visible response regardless of its source.

## Verification

- The ordinary npm test suite now checks the new computations on 5,824 generated runs across all thirteen challenges. These checks make no paid calls.
- The UI checks cover session changes, text rendering and the passing-test lock. Provider faults and invalid requests were exercised separately with simulated responses.
- For live evaluation, the test harness creates an in-memory database and scores no answers automatically. It sends only the run and question fields to the application. Test criteria and reviews stay outside the tutor. Future opt-in runs use `node tests/tutor-live.cjs --live` and consume Sarvam credits.
- [The original test](gargi-100/report.md) recorded 53 correct answers after retrying 15 unavailable responses. The new comparison reuses those same prompts. The preliminary replay with isolated turns was stopped and excluded. In the corrected replay, check the attempt identifiers in the [recorded responses](gargi-143-replay/live.jsonl) to verify follow-up grouping.

The current development server on port 4176 keeps its database in memory. Closing it loses those test attempts.
