<div align="center">

# PARAKH

**Learn to debug by finding the input that breaks the code.**

[**Launch demo ↗**](https://advaitjha111-spec.github.io/PARAKH/) &nbsp; · &nbsp; [Try the Lab](https://advaitjha111-spec.github.io/PARAKH/#/lab) &nbsp; · &nbsp; [Explore 13 challenges](https://advaitjha111-spec.github.io/PARAKH/#/challenges)

[![PARAKH landing page with an exploded orange test key and mechanical switch](docs/landing.png)](https://advaitjha111-spec.github.io/PARAKH/)

</div>

## Can a search find the right number and still be wrong?

A student writes a binary search. It compiles, finds the target and passes the first test. But the problem asks for the **first occurrence**. What happens when the same number appears three times?

PARAKH gives students a deliberately flawed algorithm and asks them to design a test that proves it wrong. They can then replay the decisions, explain the mistake and challenge the proposed fix. The goal is to help beginners turn a suspicion into a test case they can defend.

## Try it in 60 seconds

Open [First occurrence in the Lab](https://advaitjha111-spec.github.io/PARAKH/#/lab). Keep the target at `5`. Indices start at zero.

| Step | Enter in **Input array** | What to look for |
| --- | --- | --- |
| 1 · Predict | `2, 5, 8` | Press **Run test**. Both answers are index `1`. |
| 2 · Break | `2, 5, 5, 5, 8` | Run again. The search returns `2`, but the first match is at `1`. |
| 3 · Explain | **View analysis** | Move the slider to the first difference. One search returns immediately. The other records the match and keeps looking left. |

[![Lab showing the search stopping at index 2 while the expected index is 1](docs/lab.png)](https://advaitjha111-spec.github.io/PARAKH/#/lab)

**One more challenge** · Choose **Break the fix**. Can you make the revised search fail with just two numbers?

<details>
<summary>Reveal a second-round test and the side-by-side replay</summary>

Try `5, 8` with target `5`. The revised search saves index `0` but only accepts a saved index greater than zero. It reports `-1`, even though the target is the first entry.

The first-round replay below shows how the two versions diverge on the same input.

![Results screen comparing the early return with a search that keeps looking](docs/results.png)

</details>

## What students can explore

| Skill | Challenges |
| --- | --- |
| Search boundaries and counting | First occurrence · Last occurrence · Count matches · First negative |
| Ordering and ties | Maximum element · Second largest · Median value · Closest pair |
| Pairs and intervals | Two sum · Maximum subarray · Longest distinct window · Subarray sum count |
| Sequence rules | Increasing subsequence |

- **[Guides](https://advaitjha111-spec.github.io/PARAKH/#/guides)** let students predict the next step before seeing the explanation.
- **[Generate](https://advaitjha111-spec.github.io/PARAKH/#/generate)** creates practice cases within the supported challenge families and checks them locally.
- **[Dashboard](https://advaitjha111-spec.github.io/PARAKH/#/dashboard)** shows recent activity and progress on this browser.

## What runs in the preview

The public demo runs entirely in the browser. No account, API key or installation is required. Gargi currently supports typed test input and built-in hints. The public build excludes the backend, C++ playground and live Sarvam chat and voice integration.

The [JavaScript engine](web/engine.js) compares each challenge with an independent expected result. It records the values at each step so the [interface](web/) can replay the run. The orange keycaps and switch come from the [Blender source](assets/blender/switch.py) and [rendered artwork](assets/renders/).

<details>
<summary><strong>Run locally and verify the build</strong></summary>

Use Node.js 24 or newer.

```sh
git clone https://github.com/advaitjha111-spec/PARAKH.git
cd PARAKH
npm ci
npm run build
npm test
```

Open `dist/index.html` in Chrome. Rebuild after editing the source. For browser checks, serve `dist/` at `http://127.0.0.1:4173` or set `TEST_URL` to the live demo URL, then run `npm run test:views`.

The engine suite checks 69,888 generated cases and 8,265 exhaustive small-domain runs. The browser suite covers seven screens at five viewport sizes, including image loading, typed input, replay and challenge generation.

The `main` branch contains the source. GitHub Pages serves the static build from `gh-pages`. Blender is only needed to regenerate artwork. Run the script in a fresh Blender session because it resets the scene.

</details>

## Contributors

- **[Advait Jha](https://github.com/advaitjha111-spec)** — Project lead and developer. Directed the learning experience, design and testing of PARAKH.
- **OpenAI Codex** — AI coding assistant. Helped implement features, debug the interface and run regression tests..

<details>
<summary><strong>Credits and project history</strong></summary>

PARAKH builds on the PARAKH v2 starter kit. The [baseline](evidence/phase-01.md) documents the starting point. See the [reuse ledger](ops/notices.csv), [Inter license](web/inter-license.txt) and [DM Mono license](web/dm-mono-license.txt).

</details>
