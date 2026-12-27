# Phase 46.1 · Live C++ evaluation

Each run used a local PARAKH server, Chrome, Clang WASM and real Sarvam API calls. Render smoke tests are separate and do not contribute to these scores. All programs and questions were synthetic. There were 200 distinct English question strings. Each set reused short programs for related questions and follow-ups. Some prompts share a format. The answer keys were kept out of model requests.

Each question counted once. A correct answer had to address the question without material factual errors in its explanation or suggested edits. A correct number with faulty reasoning failed. Withheld replies, unavailable reviews and errors counted as misses. The grading reflects a manual assessment by the coding assistant, without independent human adjudication. The script aggregates those decisions. The two sets have different questions, so the gap does not isolate the effect of changing models.

Each set contains 65 reasoning questions, nine output mismatches, 13 compiler errors and 13 intentional nonzero exits. This tests early returns, not every type of runtime failure. The results do not measure arbitrary C++ correctness or spoken and translated answers.

## First run · 105B draft, DeepSeek review and Gemma correction check

**62/100 correct**. 17 incorrect explanations reached the student and 21 questions had no usable answer. Accuracy among delivered explanations was 78.5%.

Group | Total | Correct | Incorrect | No answer
---|---:|---:|---:|---:
analysis | 65 | 38 | 10 | 17
mismatch | 9 | 5 | 2 | 2
compile | 13 | 10 | 3 | 0
runtime | 13 | 9 | 2 | 2

Group | Total | Correct | Incorrect | No answer
---|---:|---:|---:|---:
First occurrence | 8 | 5 | 2 | 1
Maximum element | 8 | 7 | 0 | 1
Second largest | 8 | 3 | 2 | 3
Two sum | 8 | 4 | 0 | 4
Last occurrence | 8 | 4 | 3 | 1
Count matches | 8 | 3 | 4 | 1
Median value | 8 | 6 | 0 | 2
Maximum subarray | 8 | 0 | 4 | 4
Longest distinct window | 8 | 6 | 0 | 2
Subarray sum count | 7 | 5 | 1 | 1
Closest pair | 7 | 6 | 1 | 0
Increasing subsequence | 7 | 7 | 0 | 0
First negative | 7 | 6 | 0 | 1

Group | Total | Correct | Incorrect | No answer
---|---:|---:|---:|---:
supported | 78 | 61 | 17 | 0
withheld | 21 | 0 | 0 | 21
corrected | 1 | 1 | 0 | 0

[Questions, outputs, replies and grading notes](cpp461/graded.json)

Plan SHA-256: `ee3ec250c33ac1cea98dc3425fe4f23f27a067b887b973946cb1ab668c215ce1`

## Second run · GLM Flash draft, DeepSeek review and Gemma correction check

**91/100 correct**. 6 incorrect explanations reached the student and 3 questions had no usable answer. Accuracy among delivered explanations was 93.8%.

Group | Total | Correct | Incorrect | No answer
---|---:|---:|---:|---:
analysis | 65 | 59 | 4 | 2
mismatch | 9 | 9 | 0 | 0
compile | 13 | 10 | 2 | 1
runtime | 13 | 13 | 0 | 0

Group | Total | Correct | Incorrect | No answer
---|---:|---:|---:|---:
First occurrence | 8 | 8 | 0 | 0
Maximum element | 8 | 8 | 0 | 0
Second largest | 8 | 7 | 1 | 0
Two sum | 8 | 8 | 0 | 0
Last occurrence | 8 | 8 | 0 | 0
Count matches | 8 | 8 | 0 | 0
Median value | 8 | 8 | 0 | 0
Maximum subarray | 8 | 8 | 0 | 0
Longest distinct window | 8 | 6 | 1 | 1
Subarray sum count | 7 | 5 | 1 | 1
Closest pair | 7 | 7 | 0 | 0
Increasing subsequence | 7 | 5 | 2 | 0
First negative | 7 | 5 | 1 | 1

Group | Total | Correct | Incorrect | No answer
---|---:|---:|---:|---:
supported | 96 | 90 | 6 | 0
unavailable | 2 | 0 | 0 | 2
corrected | 1 | 1 | 0 | 0
withheld | 1 | 0 | 0 | 1

[Questions, outputs, replies and grading notes](cpp462/graded.json)

Plan SHA-256: `2935e90a51b367a7c7deb0d5a46ccee43ad974082d581e8b26e804361a9bbaae`

Run `node evidence/grade-461.cjs` to reproduce the tables from the saved replies and review decisions. The scripts with `--live` call paid services. A saved run skips completed IDs. The original release of the first run was 0b2c3e8.
