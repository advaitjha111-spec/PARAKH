# Gargi Viva · Voice Agents v2

Live Sarvam calls from a local PARAKH server through its normal session, run storage, ticket and WebSocket routes. The lab computed each counterexample and supplied the execution trace. No answer key was embedded in the speech or the agent instructions.

Each mode used the same two-part question in that language to isolate timing and recall. Bulbul synthesized the two parts separately. A 480, 640 or 800 ms gap separated them. The agent receives expected and returned values in its run context. This benchmark tests retrieval, listening and delivery. It cannot establish general reasoning accuracy, natural language fluency or real microphone performance.

Timing runs from the last outgoing student frame to the first agent audio chunk above a 1,400 RMS threshold. Ambient noise, packet timing and synthesis affect this estimate. The agent starts Hinglish calls with a Hindi greeting.

## Results

The first pass completed 36/39 calls. Three connections failed before any audio in the third parallel slot. All three succeeded on sequential retry. Reviewed the final transcripts against both engine values. All 39 correctly distinguished returned and expected outputs, including booleans and negative fractions. The follow-up was often a generic question. Hindi answers frequently used English technical terms. These results cover one question per call, with three different pause lengths distributed across the 13 tasks.

39 of 39 cases returned spoken answers with captions after retries. 39 had a single agent caption and no detected speech before the end of the question. Median response onset was 1733 ms.

Initial attempts without a usable answer that were retried: Second largest (Hinglish), Median value (Hinglish), First negative (Hinglish). Earlier calibration calls are excluded.

| Challenge | Mode | Input | Target | Returned | Expected | Gap (ms) | Reply delay (ms) | Gargi’s transcript |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| First occurrence | English | 2, 2, 2 | 2 | 1 | 0 | 480 | 2491 | Well, your code returned one, but the expected answer was zero. Why do you think that happened? |
| First occurrence | Hindi | 3, 3, 3 | 3 | 1 | 0 | 480 | 1814 | आपके कोड ने one return किया है, लेकिन expected answer zero था। आपको क्या लगता है, ऐसा क्यों हुआ? |
| First occurrence | Hinglish | 3, 3, 3 | 3 | 1 | 0 | 480 | 1633 | हाँ, यहाँ mismatch है। expected output zero था, लेकिन आपके code ने one return किया है। आपको क्या लगता है, ऐसा क्यों हुआ? |
| Maximum element | English | -4 | — | 0 | -4 | 640 | 1603 | Well, your code returned zero, but the expected answer was negative four. Any idea why that happened? |
| Maximum element | Hindi | -3 | — | 0 | -3 | 640 | 1619 | देखिए, आपके कोड ने zero return किया है, लेकिन expected answer minus three था। आपको क्या लगता है, ऐसा क्यों हुआ? |
| Maximum element | Hinglish | -2 | — | 0 | -2 | 640 | 1778 | इस टेस्ट में expected output माइनस टू था, लेकिन आपके code ने zero return किया है। आपको क्या लगता है, ऐसा क्यों हुआ? |
| Second largest | English | 1, 2, 2 | — | 2 | 1 | 800 | 1607 | Well, your code returned 2, but the expected answer was 1. Any idea why that happened? |
| Second largest | Hindi | 3, 7, 7, -4 | — | 7 | 3 | 800 | 1726 | आपके कोड ने 7 return किया है, लेकिन expected answer 3 था। आपको क्या लगता है, ऐसा क्यों हुआ? |
| Second largest | Hinglish | -2, -9, -2 | — | -2 | -9 | 800 | 1633 | हाँ, यहाँ mismatch है। इस test case में expected output माइनस नाइन था, लेकिन आपके code ने माइनस टू return किया है। आपको क्या लगता है, ऐसा क्यों हुआ? |
| Two sum | English | 6 | 12 | true | false | 480 | 1800 | Well, your code returned true, but the expected result was actually false. Any idea why that happened? |
| Two sum | Hindi | 6 | 12 | true | false | 480 | 1812 | देखिए, आपके code ने true return किया है, लेकिन expected answer false था। आपको क्या लगता है, ऐसा क्यों हुआ? |
| Two sum | Hinglish | 7 | 14 | true | false | 480 | 1861 | हाँ, यहाँ एक mismatch है। इस case में expected output false था, लेकिन आपके code ने true return किया है। आपको क्या लगता है, ऐसा क्यों हुआ? |
| Last occurrence | English | 2, 2 | 2 | 0 | 1 | 640 | 1661 | Well, your code returned zero, but the expected answer was one. Any idea why that happened? |
| Last occurrence | Hindi | 3, 3 | 3 | 0 | 1 | 640 | 1713 | आपके code ने zero return किया है, लेकिन expected answer one था। आपको क्या लगता है, ऐसा क्यों हुआ? |
| Last occurrence | Hinglish | 3, 3 | 3 | 0 | 1 | 640 | 1789 | हाँ, यहाँ एक mismatch है। expected output एक था, लेकिन आपके code ने zero return किया है। आपको क्या लगता है, ऐसा क्यों हुआ? |
| Count matches | English | 2, 2 | 2 | 1 | 2 | 800 | 1680 | Well, your code returned one, but the expected result was two. Any idea why that happened? |
| Count matches | Hindi | 3, 3 | 3 | 1 | 2 | 800 | 1828 | आपके कोड ने एक return किया है, लेकिन expected answer दो था। आपको क्या लगता है, ऐसा क्यों हुआ? |
| Count matches | Hinglish | 3 | 3 | 0 | 1 | 800 | 1733 | हाँ, यहाँ mismatch है। इस case में expected output एक था, लेकिन actual return zero आया है। आपको क्या लगता है, ऐसा क्यों हुआ? |
| Median value | English | -7, 1, -2, 2 | — | 1 | -0.5 | 480 | 2083 | Well, your code returned 1, but the expected result was negative 0.5. Any idea why that happened? |
| Median value | Hindi | -2, 3, 4, -4 | — | 3 | 0.5 | 480 | 1769 | आपके कोड ने three लौटाया है, लेकिन expected answer zero point five था। आपको क्या लगता है, यहाँ क्या गड़बड़ हुई? |
| Median value | Hinglish | 0, 2, 0, 2 | — | 2 | 1 | 480 | 2231 | हाँ, actually यहाँ mismatch है। expected output एक था, लेकिन आपके code ने दो return किया है। आपको क्या लगता है, ऐसा क्यों हुआ? |
| Maximum subarray | English | -6, -7, -12 | — | 0 | -6 | 640 | 1685 | Well, your code returned zero, but the expected answer was negative six. Any idea why that happened? |
| Maximum subarray | Hindi | -1, -5, -9 | — | 0 | -1 | 640 | 1719 | आपके code ने zero return किया है, लेकिन expected answer minus one था। आपको क्या लगता है, ऐसा क्यों हुआ? |
| Maximum subarray | Hinglish | -9, -4, -5 | — | 0 | -4 | 640 | 1626 | हाँ, यहाँ mismatch है। expected output minus four था, लेकिन आपके code ने zero return किया है। आपको क्या लगता है, ऐसा क्यों हुआ? |
| Longest distinct window | English | -9, -10, -12, -5, -6, -2, -6, -12, -5, -3, -11 | — | 7 | 6 | 800 | 1789 | Well, your code returned seven, but the expected answer was six. Take a look at the logic and let me know what you think. |
| Longest distinct window | Hindi | 1, 1, 0, 0, 1, 2, 0, 1, 1, 0, 1, 0 | — | 4 | 3 | 800 | 1688 | आपके कोड ने चार return किया है, लेकिन expected answer तीन था। आपको क्या लगता है, यह अंतर क्यों आया? |
| Longest distinct window | Hinglish | 0, 1, 2, 1, 0 | — | 4 | 3 | 800 | 1699 | हाँ, यहाँ mismatch है। expected output तीन था, लेकिन आपके code ने चार return किया है। आपको क्या लगता है, गड़बड़ कहाँ हुई होगी? |
| Subarray sum count | English | 0, 0, 2 | 2 | 1 | 3 | 480 | 1705 | Well, your code returned one, but the expected answer was three. Any idea why that might be happening? |
| Subarray sum count | Hindi | 4, 3, -7, 3 | 3 | 2 | 3 | 480 | 1709 | आपके कोड ने 2 return किया है, जबकि expected answer 3 था। आपको क्या लगता है, यहाँ क्या गड़बड़ हो रही है? |
| Subarray sum count | Hinglish | 0, 1, 2 | 3 | 1 | 2 | 480 | 1758 | हाँ, यहाँ mismatch है। expected output दो था, लेकिन आपके code ने सिर्फ एक return किया है। आपको क्या लगता है, ऐसा क्यों हुआ? |
| Closest pair | English | 60, 65, 66 | — | 5 | 1 | 640 | 1916 | Well, your code returned five, but the expected answer was one. Any idea why that happened? |
| Closest pair | Hindi | -65, -56, -56 | — | 9 | 0 | 640 | 2019 | देखिए, आपके कोड ने nine लौटाया है, लेकिन expected answer zero था। आपको क्या लगता है, ऐसा क्यों हुआ? |
| Closest pair | Hinglish | 9, 14, 15 | — | 5 | 1 | 640 | 1733 | हाँ, इसमें mismatch है। इस test case में expected output एक था, लेकिन आपके code ने पाँच return किया है। आपको क्या लगता है, ऐसा क्यों हुआ? |
| Increasing subsequence | English | 2, 2 | — | 2 | 1 | 800 | 1795 | Well, your code returned two, but the expected answer was one. Does that make sense to you? |
| Increasing subsequence | Hindi | 3, 3 | — | 2 | 1 | 800 | 1841 | आपके कोड ने 2 return किया है, लेकिन expected answer 1 था। आपको क्या लगता है, ऐसा क्यों हुआ? |
| Increasing subsequence | Hinglish | 3, 3 | — | 2 | 1 | 800 | 1588 | हाँ, यहाँ mismatch है। expected output एक था, लेकिन आपके code ने दो return किया है। आपको क्या लगता है, ऐसा क्यों हुआ? |
| First negative | English | -4 | — | -1 | 0 | 480 | 1863 | Well, your code returned negative one, but the expected answer was zero. Any idea why that happened? |
| First negative | Hindi | -3 | — | -1 | 0 | 480 | 1716 | देखिए, आपके कोड ने minus one लौटाया है, लेकिन expected answer zero था। आपको क्या लगता है, ऐसा क्यों हुआ? |
| First negative | Hinglish | -2 | — | -1 | 0 | 480 | 1548 | हाँ, यहाँ mismatch है। इस test case में expected output zero था, लेकिन आपके code ने minus one return किया है। आपको क्या लगता है, ऐसा क्यों हुआ? |
