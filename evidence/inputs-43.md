# Phase 43 · Local verification

## Numeric input

- `node tests/inputs43.cjs` checks English, Hindi and Hinglish examples, both repetition orders across counts 1–20, negative targets, nine digit scripts, invalid input, numeric translation order, long text and a headless Lab run. The original array survives an invalid speech draft.
- `node tests/uploads43.cjs` checks that a client disconnect interrupts the speech provider request, verifies that bytes after the JPEG end marker are stripped and rejects a missing end marker. This uses synthetic buffers and a local provider fixture.
- `node tests/worksheet.cjs` checks browser consent, image preview, editing and manual submission. `node tests/mayura.cjs` checks the translation workflow and session boundaries.
- `npm run review` exercises the broader frontend, backend, accessibility, playground and build checks.

## Scope

Speech parsing consumes the returned transcript. It supports a bounded number vocabulary and numeric digits, not unrestricted natural language. Worksheet validation operates on the fields extracted by Document AI. Students should check handwriting and ambiguous signs before running.

The translation guard rejects changed numeric sequences and missing protected fragments. Long input is split at word boundaries into at most four calls. It cannot verify the meaning of every sentence or distinguish Hindi from Marathi using script alone. Cancellation cannot refund a provider request already processed. No live provider or Render changes were made for this phase.
