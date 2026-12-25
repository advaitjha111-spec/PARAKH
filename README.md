# PARAKH · Prove me wrong

PARAKH helps students practice debugging by finding inputs that break an algorithm. The challenge is to predict the result, expose a mistake and explain which decision caused it.

**Phase 01 · Baseline and tests**

This repository contains the project scope, setup template, browser tests and recorded results. The working frontend, Blender assets and backend are still local. This checkout cannot launch the app on its own.

## Try a debugging challenge

A binary search must return the **first** position of a target in a sorted array. The function stops as soon as it finds a match. Can you find an input that proves this rule is insufficient?

| Input | Target | Expected index | Returned index |
| --- | --- | --- | --- |
| `[2, 5, 8]` | 5 | 1 | 1 |
| `[2, 5, 5, 5, 8]` | 5 | 1 | 2 |

Both searches find the right value. In the second array, the middle position is already a match, so the function returns before checking the earlier `5`. What should the search do after recording a match?

In the local Lab, students can enter their own input, compare the outputs and replay the execution step by step. Gargi offers optional tutoring in English, Hindi and Hinglish. The public baseline tests use mocked provider responses and do not evaluate live tutoring.

## Verify this checkout

With Node.js 24 or newer, run the following from the repository root.

```sh
npm test
```

This checks the saved results for all seven routes at five viewport sizes and verifies the recorded engine summary. It requires no API key. It does not rerun the engine or open a browser.

### Run the browser tests against a separate app

If you already have the PARAKH v2 app running locally, install Chrome and run these commands in this checkout.

```sh
npm ci
npm run test:views
```

The browser tests connect to `http://127.0.0.1:4173` by default. Set `TEST_URL` to use another local address. Use an isolated test instance because the checks submit sample inputs.

## Phase 01 evidence

- [Scope, learning objective and 90-second demo](evidence/phase-01.md)
- [Engine and API results](evidence/baseline.txt) — 64,512 generated checks with zero failures
- [Chrome results](evidence/views.txt) — 35 route and viewport combinations
- [Starter kit and dependency credits](ops/notices.csv)
