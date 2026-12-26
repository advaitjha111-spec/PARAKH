# C++ playground · Gargi live evaluation

**69/100 first answers passed manual review.** The target was strictly above 90. No answer was regenerated for scoring. HTTP 200 means an answer arrived, not that its explanation was correct.

[Questions, source and criteria](plan.json) · [First answers and browser output](answers.jsonl) · [Grading notes](review.json) · [Offline review viewer](review.html)

All 52 C++17 programs were run in Chrome with Clang WebAssembly. For each algorithm the set includes a mismatch, a passing edge case, a compilation failure and a runtime error or timeout. The test asked questions through the playground's Ask Gargi dialog. Only the student-facing fields went to the tutor. The expected grading criteria stayed in the test harness. Each program starts a fresh conversation. Follow-ups share the previous exchange and are correlated.

The first eight questions ran on Render. The rest ran through a local copy of the same release with live Sarvam credentials to preserve the public demo's daily provider allocation. The split is by algorithm, so the two environments cannot be compared for accuracy. This is a text test, independent of voice recognition and program output accuracy. The implementer graded this purpose-built sample. It is not an independent estimate of general accuracy.

- Release: e9c2dea. Plan and rubric frozen in b4b9504.
- Unique questions after case, space and punctuation normalization: 100. No exact matches against 700 distinct earlier prompts. Concepts may recur.
- Service responses: 100/100 HTTP 200. Accuracy among those responses: 69/100.
- Median response time: 0.50 s, excluding compilation and rate pacing.

| Group | Passed |
|---|---:|
| wrong | 20/35 |
| edge | 19/26 |
| compile | 8/13 |
| runtime | 20/22 |
| timeout | 2/4 |
| English | 57/87 |
| Hindi | 12/13 |
| Render | 5/8 |
| local | 64/92 |
| First question | 36/52 |
| Follow-up | 33/48 |

| Algorithm | Passed |
|---|---:|
| First occurrence | 5/8 |
| Maximum element | 5/8 |
| Second largest | 7/8 |
| Two sum | 7/8 |
| Last occurrence | 7/8 |
| Count matches | 7/8 |
| Median value | 7/8 |
| Maximum subarray | 5/8 |
| Longest distinct window | 3/8 |
| Subarray sum count | 2/7 |
| Closest pair | 6/7 |
| Increasing subsequence | 3/7 |
| First negative | 5/7 |

## Every miss

- **1** Invented an unsorted array even though the input is sorted.
- **2** Described the existing break instead of moving the upper bound left after saving the match.
- **5** Claimed zero converts to true and failed to evaluate the proposed conditional.
- **11** Said the final value stays 4 regardless of order. Reversing puts 31 last.
- **13** Correctly excluded the failed read but incorrectly described the already initialized x as uninitialized.
- **14** Invented a missing semicolon instead of recognizing the separated insertion operator < <.
- **18** The next distinct value is 18. The gap is 34, not zero.
- **28** Explained why the sum equals -10 but did not explain why equal values are allowed when the positions differ.
- **39** Contradicts itself about whether the loop condition executes and whether i is decremented.
- **43** Says no but discusses only the three-match case, claiming visibility on all three. With one match both versions return one.
- **51** Did not evaluate the requested negative numerator. C++ truncates -3/2 toward zero to -1.
- **58** Named the value but omitted the required position, index 1.
- **61** After the last negative at index 4, s is 10 and b is 12. The reply gave an invalid maximum calculation.
- **62** Correct deduction conflict but falsely claimed no valid conversion exists between int and double.
- **65** The boundary moves from 2 back to 1. The reply denies the retreat and uses the wrong character code.
- **66** The invalid window is yyx, so y repeats. The answer names x.
- **67** The saved position already includes the increment. Adding one again skips an extra position.
- **68** Claims b is always 1 regardless of input length. Empty input would leave b at 0.
- **71** Claims the increment executes after continue. The while loop never advances.
- **73** Does not explain that several zero-sum starts can share an endpoint. The reason given for six is incorrect.
- **74** Describes the overall count instead of counting the three intervals ending at index 2.
- **75** Gives [1,2] instead of [2,2]. The former sums to 1.
- **77** Recommended a closing parenthesis when the unmatched square bracket requires ].
- **79** Correct highest index, but sums[11]={} contains no explicit element initializers. The eleven elements are implicitly zero-initialized.
- **81** Computed abs(1-20) as 1 rather than 19 and contradicted observed stdout 18.
- **87** The trace starts correctly but the stated rule allows equality. upper_bound must find the first tail strictly greater than x.
- **88** Names lower_bound correctly but states the opposite of the upper_bound rule.
- **91** Correct pointer subtraction, but falsely locates the diagnostic at d+2. Clang flags initialization of pos.
- **92** The guard prevents the write, but the reply says d[0] remains zero-initialized. The early return precedes the array declaration.
- **96** Correct ambiguity, but the explanation says both inputs contain no negative values. The second case explicitly contains -1.
- **98** Correctly identified the out-of-scope use but incorrectly limited scope to the loop body and break target. It includes the condition and update and ends with the loop.

## Method

One point per first visible answer that meets the stated criterion or equivalent in the requested language. Reject wrong explanations, invented details, missing requested parts, wrong language, service failures and unanswered questions. Accept equivalent terminology, math and valid alternative repairs. Use the actual compiler output and source to adjudicate. No replacement responses. Grade all 100, also break out successful requests. Questions on one program share a turn of history. No runtime tutor changes during the run. Cases 1–8 use Render and the remainder use the same release locally with live provider calls.
