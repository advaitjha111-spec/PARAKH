# PARAKH · Prove me wrong

[Open the live preview](https://advaitjha111-spec.github.io/PARAKH/) · [Start in the Lab](https://advaitjha111-spec.github.io/PARAKH/#/lab) · [Browse 13 challenges](https://advaitjha111-spec.github.io/PARAKH/#/challenges)

PARAKH helps students learn debugging by finding an input that proves an algorithm wrong. Predict the result, run your own test and replay the decisions that led to the output.

## Try a one-minute challenge

Open **First occurrence** in the Lab. The function should return the first position of the target, counting from zero. Predict the answer before running each test.

| Sorted input | Target | Expected index | Returned index |
| --- | ---: | ---: | ---: |
| `[2, 5, 8]` | 5 | 1 | 1 |
| `[2, 5, 5, 5, 8]` | 5 | 1 | 2 |

Both searches find a 5. On the second run, step through the search and pause at the first match. Which positions could still contain an earlier 5? Try **Break the fix** to challenge the revised algorithm.

## What you can use today

- Enter arrays and targets, compare expected and actual results, and step through the execution trace.
- Use Gargi’s typed test input, built-in hints and guided exercises. Try typing `two, five, eight target five`.
- Generate practice cases for supported algorithms and review progress saved in this browser.

| Topic | Challenges |
| --- | --- |
| Search and counting | First occurrence, last occurrence, count matches, first negative |
| Values and ranking | Maximum element, second largest, median value, closest pair |
| Pairs and intervals | Two sum, maximum subarray, longest distinct window, subarray sum count |
| Subsequences | Increasing subsequence |

The preview runs entirely in the browser. No sign-in or API key is needed. The backend, C++ playground, and live Sarvam chat and voice features are reserved for later releases.

## Run locally

Use Node.js 24 or newer.

```sh
git clone https://github.com/advaitjha111-spec/PARAKH.git
cd PARAKH
npm ci
npm run build
```

Open `dist/index.html` in Chrome. Run the build again after editing the source.

## Verify the frontend

- `npm test` checks the saved baseline evidence and runs the current algorithm tests.
- `npm run test:views` checks all seven screens at five viewport sizes using Chrome. Set `TEST_URL` to the preview URL or a locally served build. The default is `http://127.0.0.1:4173`.

## Source and artwork

The project builds on the PARAKH v2 starter kit. The [web source](web/) includes the [algorithm engine](web/engine.js). The [Blender script](assets/blender/switch.py), [rendered components and keycaps](assets/renders/) and [icons](assets/icons/) are included. The Blender script resets the current scene, so use a fresh Blender session. The preview uses pre-rendered artwork and needs no Blender installation.

[Phase 01 baseline](evidence/phase-01.md) · [Asset and dependency credits](ops/notices.csv) · [Inter license](web/inter-license.txt) · [DM Mono license](web/dm-mono-license.txt)

The `main` branch contains the source. GitHub Pages serves the static build from `gh-pages`.
