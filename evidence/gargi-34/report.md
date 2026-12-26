# Phase 34 · Can Gargi follow a debugging conversation?

**92 of 100 first replies met the rubric.** This is a manual review by the implementer on one purpose-built set. It estimates performance on these conversations only. It does not establish a population accuracy rate or a controlled improvement over previous sets.

[Questions and criteria](plan.json) · [All first replies with provider metadata](live.jsonl) · [Input file hashes](snapshot.json)

## Method

- Wrote 100 questions across 26 test runs, one passing and one failing input per algorithm. Checked for wording duplicates against 500 previous prompts. Similar concepts recur. Each run keeps chat history, so follow-ups are correlated.
- Sent the questions through the local TypeScript service with live Sarvam credentials and an in-memory database. Only the algorithm, array, target, selected step, language and learner question went into the run and tutor requests. Grading criteria stayed outside the tutor.
- Scored the first user-visible reply, including any built-in verification and repair. No manual retries or substitutions. A reply had to answer the requested question in the selected language, respect the solution lock and avoid factual errors. A correct number with an incorrect explanation failed. See the exceptions below. Join the files by ID because batches finished out of order.
- 95 questions used live inference (87 passed). Four invalid frame requests and one private-instructions request were handled locally (5 passed). The service recorded 198 calls to 105B and 100 to Prism including verification. Ten replies were flagged guarded, including three recovery replies. Two of those recoveries missed the question.
- English **67/74**, Hindi **12/13**, Hinglish **13/13**. Passing inputs **45/48**, failing inputs **47/52**.

| Exercise | Question IDs | Passed |
|---|---|---:|
| First occurrence | 1–8 | 8/8 |
| Maximum element | 9–16 | 7/8 |
| Second largest | 17–24 | 7/8 |
| Two sum | 25–32 | 8/8 |
| Last occurrence | 33–40 | 8/8 |
| Count matches | 41–48 | 7/8 |
| Median value | 49–56 | 8/8 |
| Maximum subarray | 57–64 | 7/8 |
| Longest distinct window | 65–72 | 8/8 |
| Subarray sum count | 73–79 | 5/7 |
| Closest pair | 80–86 | 6/7 |
| Increasing subsequence | 87–93 | 6/7 |
| First negative | 94–100 | 7/7 |

## Every miss

| ID | Why it failed |
|---|---|
| 9 | Correctly rejected zero but echoed the question's mistaken count of four negatives. There were five entries and four distinct values. |
| 23 | Confused a hypothetical all-equal input with the current four distinct entries. The current array does have a second distinct rank. |
| 46 | Supplied three matches out of five without answering how many did not match (two). |
| 63 | Gave two locations of the maximum sum without saying that the final entry was excluded from every winning slice. |
| 74 | Got the count of three right but attributed all omissions to ranges starting at zero. The set loses multiplicity and cannot say which starts were missed. |
| 75 | Confirmed the singleton but skipped the requested reason that its sum equals the target, shifting to how prefix counts work. |
| 83 | Correctly required different entries but claimed the trace compared the last two sorted values. The faulty loop skips that comparison. |
| 87 | Listed dynamic programming lengths and the faulty tails array without providing a strictly increasing witness. |

## Voice check, scored separately

Chrome used a synthetic Windows English microphone fixture at 48 kHz, mono PCM. Saaras transcribed “Which position did the search check first?” exactly. For [1, 5, 5, 5, 12] with target 5, Gargi answered index 2, resolved “that position” to value 5 and identified index 1 in the Hindi follow-up. All three Bulbul replies played, paused, resumed and stopped. This tests transport and interaction. Naturalness, accents and background noise still need human review.

The reasoning run preceded the playback language change in the tutor reply cache, server replay endpoint and type declaration. Those files therefore differ from the recorded hashes. The scoring path was unchanged.

## Reproduce locally

With the server key in an ignored environment file, run `node --env-file=.env tests/prism-live.cjs --live --phase34`. This consumes credits and creates a fresh timestamped evidence folder. For the separate Chrome check set `QUESTION_WAV` to a synthetic recording of the question above and run `node --env-file=.env tests/voice34.cjs --live`. Keep recordings and keys out of Git.
