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

## Choose a version

| Where to start | What you can try |
| --- | --- |
| [GitHub Pages demo](https://advaitjha111-spec.github.io/PARAKH/) | All 13 challenges, typed test inputs, replay, guides and browser progress. No setup or key required. |
| [Connected Lab](server/) · local port 4173 | The server checks each run again and stores it in SQLite. Add a Sarvam key for conversational tutoring and speech. |
| [C++ playground](playground/) · local port 4174 | Write a complete program, supply standard input and optionally compare the output with your prediction. |

The public demo runs from `gh-pages`. The connected Lab and playground run separately from the source on `main`. The playground compiles C++ in a browser worker using Clang WebAssembly. Compilation and execution share a ten-second limit. Use trusted examples in this beta. It has no hidden tests or server-side grading.

## Ask Gargi about a run

In the connected Lab, submit the duplicate search above, open **Gargi → Ask Gargi** and ask *“Why did the search stop at index 2?”* Then ask *“What did it know about index 1 at that point?”* Try a passing input too. Gargi should help you inspect the trace while keeping the solution hidden.

The [engine](web/engine.js) determines the verdict. The [tutor](server/tutor.cjs) uses the saved attempt, [computed facts](server/tutor-evidence.cjs) and [response checks](server/tutor-review.cjs) to explain it. Sarvam 105B Conversations handles questions and topic selection. Saaras v4 transcribes speech and Bulbul v4 Flash reads replies aloud.

**How reliable is the tutor?** In the [Phase 14.4 live evaluation](evidence/phase-14-4.md), 86 of 100 fresh typed questions across all 13 challenges passed manual review. A correct answer had to address the question without giving away a protected solution. Some replies still confused indices with values or referred to the wrong step. The [scored answers](evidence/gargi-144/report.md) include misses. This score covers typed tutoring only. Speech adapters have mock coverage.

## Run the full project

Install Node.js 24 or newer and Chrome for the browser tests. No Docker or separate database installation is required.

```
git clone https://github.com/advaitjha111-spec/PARAKH.git
cd PARAKH
npm ci
npm start
```

Open [the local Lab](http://127.0.0.1:4173/lab). The server creates a local SQLite file and groups attempts by anonymous browser session. There are no student accounts. Start the [C++ playground](http://127.0.0.1:4174/) in a second terminal with **npm run sandbox**.

**Optional Sarvam setup** · Copy [.env.example](.env.example) to **.env** in the project root, set **SARVAM_API_KEY** and restart the server. Keep the file private. Live requests use credits and may send the question, run details, recent turns or recorded audio to Sarvam. Avoid sensitive inputs.

## Check the build

| Command | Coverage |
| --- | --- |
| npm test | 69,888 generated cases, 8,265 exhaustive runs, API, recovery, queue, tutor checks and 5,824 generated evidence checks |
| npm run review | Local tests plus Chrome checks for seven screens, replay, offline use and Gargi |
| npm run test:sandbox | Custom C++, output comparison, compiler diagnostics, timeout and recovery |
| npm run build | Static site in **dist/** |
| npm run build:offline | Portable **Open-Parakh.html** with embedded artwork |

These checks do not require live Sarvam calls. The [live regression runner](tests/tutor-live.cjs) requires explicit opt-in and consumes credits.

## Build history

- **01–05** · [Starting point](evidence/phase-01.md), [engine and trace model](docs/ENGINE.md), [Blender switch](assets/blender/switch.py) and [rendered keycaps](assets/renders/). Run the Blender script in a fresh scene because it resets the scene.
- **06–12** · [Local API](server/main.cjs), [SQLite storage](server/store.cjs), verification queue and release checks.
- **13** · [C++ worker](playground/worker.js) and [browser tests](tests/playground.cjs).
- **14–14.4** · [Gargi](evidence/phase-14.md), [follow-ups](evidence/phase-14-1.md), [edge cases](evidence/phase-14-2.md), [evidence review](evidence/phase-14-3.md) and [verification results](evidence/phase-14-4.md).

## Contributors

- **[Advait Jha](https://github.com/advaitjha111-spec)** — Project lead and developer. Directed the learning experience, design and testing of PARAKH.
- **OpenAI Codex** — AI coding assistant. Helped implement features, debug the interface and run regression tests.

<details>
<summary><strong>Credits and project history</strong></summary>

PARAKH builds on the PARAKH v2 starter kit. The [baseline](evidence/phase-01.md) documents the starting point. See the [reuse ledger](ops/notices.csv), [Inter license](web/inter-license.txt) and [DM Mono license](web/dm-mono-license.txt).

</details>
