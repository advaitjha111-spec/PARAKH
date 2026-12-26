# Phase 29 · Worksheet input

The local browser test used one synthetic, clearly printed English worksheet with a binary search example. No personal files were sent. Sarvam Document AI returned a job, completed it and extracted the five input values [-12, -2, -2, 8, 19] and target -2. This sample does not establish handwriting or multilingual OCR accuracy.

The chooser and preview made zero requests before Read image. The original Lab fields stayed unchanged through review. The test rejected an unsorted edit, then changed 19 to 20, applied the array and ran it explicitly. The expected first index was 1 and the candidate returned 2. The dialog fit widths of 320, 390 and 1020 CSS pixels.

Run `node tests/worksheet.cjs` for fixtures or `node --env-file=.env tests/worksheet.cjs --live` for a billable document job in Chrome. The server accepts one JPEG per request up to 1,200,000 bytes. One job reserves one unit of the hosted allowance. Polls are bounded and results must contain 1 to 20 signed integers in the Lab range. An absent target is left blank for the learner.

Scope is one input for the selected challenge. PDF import, full problem generation, automatic submissions and grading from a photo are outside this phase.
