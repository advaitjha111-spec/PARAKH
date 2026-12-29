<div align="center">

# PARAKH · Prove me wrong

**Learn to debug by finding the input that breaks the code.**

[**Open PARAKH**](https://advaitjha111-spec.github.io/PARAKH/launch.html) · [Direct Render link](https://parakh-lab-wkzo.onrender.com/)

Open PARAKH checks server readiness for up to 75 seconds before offering a retry. If Render is waking up, try the [browser-only Lab](https://advaitjha111-spec.github.io/PARAKH/#/lab) right away. Return to the live demo for Gargi and synced progress.

[**Watch in English · 1:30**](https://advaitjha111-spec.github.io/PARAKH/demo.html?lang=en&v=62) &nbsp; · &nbsp; [**हिन्दी में देखें · 1:32**](https://advaitjha111-spec.github.io/PARAKH/demo.html?lang=hi&v=62)

[Present the seven slides](https://advaitjha111-spec.github.io/PARAKH/phase59/PARAKH-Judges.html) &nbsp; · &nbsp; [PDF](https://advaitjha111-spec.github.io/PARAKH/phase59/PARAKH-Judges.pdf) &nbsp; · &nbsp; [PowerPoint with notes](https://advaitjha111-spec.github.io/PARAKH/phase59/PARAKH-Judges.pptx) &nbsp; · &nbsp; [Run locally](#run-locally)

[![Binary search returns the wrong index when a value repeats. Replay shows the early return.](docs/lab-demo.gif)](https://parakh-lab-wkzo.onrender.com/lab)

</div>

A binary search finds a 5. But did it find the **first** 5? In PARAKH, students design the test, watch the code run and explain the mistake. Then they try to break the proposed fix.

## Try it in 60 seconds

**First time here?** Choose **Watch demo** on the [home page](https://parakh-lab-wkzo.onrender.com/). Follow a maximum-element test in English or हिन्दी, then select **Try it yourself** to open the same challenge.

**Ready for another puzzle?**

Open the [guided Lab](https://parakh-lab-wkzo.onrender.com/lab) and choose **Continue as guest** if prompted. Follow the highlighted step above the challenge. Edit the input, run the test, then compare the two results.

Start with **First occurrence** and keep the target at **5**. Array positions start at zero.

| What to do | What to watch |
| --- | --- |
| Run `2, 5, 8` | The code returns index **1**. This case passes. |
| Run `2, 5, 5, 5, 8` | The code returns **2**. The first 5 is at **1**. |
| Choose **Gargi Viva** below the verdict | Explain why the search stopped. Type or dictate your answer, review the follow-up, then return to the Lab. |
| Select **View analysis** and jump to the first difference | At step 4, one search returns immediately. The other saves the match and keeps looking left. |
| Choose **Break the fix** | Can you expose a different mistake using just two numbers? |

<details>
<summary>Reveal a two-number counterexample</summary>

Try `5, 8` with target `5`. The revised search saves index zero but only accepts a saved index greater than zero. It returns `-1` even though the target is the first entry.

![Side-by-side replay of the first bug](docs/results.png)

</details>

## Choose your next exercise

| I want to… | Where to go |
| --- | --- |
| Find another bug | In [Challenges](https://parakh-lab-wkzo.onrender.com/challenges), choose **Two sum**. Try a single `5` with target `10`. Can the same position count twice? |
| Understand a trace | Pause on a step and select **Ask Gargi about this step**. Compare the answer with the variables on screen. |
| Practise explaining my reasoning | After finding a counterexample, start [Gargi Viva](#gargi-viva--phase-30). Answer by voice or text and respond to a follow-up. |
| Debug my own C++ | Open the [playground](https://parakh-lab-wkzo.onrender.com/playground), choose **Try example**, then **Trace**. Run up to eight custom cases and download a debugging report. |
| Learn in my language | Open [Guides](https://parakh-lab-wkzo.onrender.com/guides). All 13 Hindi tutorials include timed captions. Nine other Indian languages use translation and speech on demand. |
| Use a paper exercise | [Scan a sample worksheet](#scan-a-worksheet--phase-29). Check the signs and repeated values before applying the input. |

## Plan a week with Indus Cowork

1. Open [Dashboard](https://parakh-lab-wkzo.onrender.com/dashboard) and expand **Plan my week with Cowork**. Review the summary of your attempts, rounds and latest Viva ratings.
2. Choose **Copy for Cowork**. Open [Indus Cowork](https://indus.sarvam.ai/indus), sign in and send the summary in a new chat.
3. Paste the seven assignments back into PARAKH and choose **Show my week**. Each day opens its challenge. Use **Update plan** to replace the list or **Keep current plan** to return to it.

You control what leaves the dashboard. The summary omits your name, code and test inputs. Save the reply in Cowork if you need it after reloading. PARAKH checks the topic IDs and format. Check the suggested reasoning against the execution trace.

[Coach setup and privacy](docs/COWORK.md) · [Import tests](tests/cowork.cjs) · [Sarvam integrations](#how-gargi-works) · [Reliability audit](evidence/phase-48.md)

## How to read the results

The Lab compares each input with a reference implementation. A pass covers that input only. Editing the array or target clears the old replay until you run the test again. For unsorted binary search inputs, **Sort array** lets you review the corrected order before running.

The [C++ tutor evaluation](evidence/phase-46-1.md) recorded 91 usable, correct first replies on the second set of 100 English questions. Six contained errors and three had no usable reply. This measures that question set only. For an earlier guided Lab evaluation, [inspect individual answers and misses](https://advaitjha111-spec.github.io/PARAKH/gargi.html).

## Try a question about one step

1. In the [live Lab](https://parakh-lab-wkzo.onrender.com/lab), run a test and pause the trace.
2. Choose **Ask Gargi about this step**. Sarvam 105B generates three questions from the saved run and selected frame. Prism reviews them before they appear.
3. Pick a question, edit it if you like, then press **Ask Gargi**. You can also type your own question or choose **Suggest questions** inside Gargi.

Suggestions send the selected observation and verified changes, array, task and results to Sarvam. The server checks run ownership and reconstructs the trace. It excludes conversation history and solution code from suggestion requests. If review fails or the provider is unavailable, the panel offers manual entry without canned suggestions.

Phase 19 keeps passing runs locked while letting students ask for an explanation without a solution. Phase 28 ties follow-ups to the selected trace step and checks requested step numbers before asking a model.

## How Gargi works

In the hosted test above, Gargi correctly explained that the function returns at the first matching midpoint instead of continuing left. Try a follow-up such as *“What had it checked to the left?”* Gargi uses the same saved attempt. The 100-question evaluation below was a separate test of typed replies.

**Trace a live API request.** Run a test in the [Lab](https://parakh-lab-wkzo.onrender.com/lab), select a step and ask Gargi about a value you see. The [browser](https://github.com/advaitjha111-spec/PARAKH/blob/cd0c8cfd5972a8e227c0ddcbcb78a4240d795a25/web/ux.js#L200-L214) sends your question to [`POST /api/tutor`](https://github.com/advaitjha111-spec/PARAKH/blob/cd0c8cfd5972a8e227c0ddcbcb78a4240d795a25/server/main.cts#L214-L215). The server reconstructs the saved run, asks Sarvam 105B for a draft and [calls Prism to review it](https://github.com/advaitjha111-spec/PARAKH/blob/cd0c8cfd5972a8e227c0ddcbcb78a4240d795a25/server/tutor.cjs#L224-L232). The [shared HTTP client](https://github.com/advaitjha111-spec/PARAKH/blob/cd0c8cfd5972a8e227c0ddcbcb78a4240d795a25/server/main.cts#L42-L55) sends authenticated requests to `https://api.sarvam.ai/`. The API key stays on the server.

| Sarvam product | Student action | Implementation and evidence |
| --- | --- | --- |
| **Indus Cowork** · weekly practice | Review your progress, copy it into Cowork and paste seven assignments back into the Dashboard. Each day opens its challenge. | [Manual workflow and agent instructions](docs/COWORK.md) · [Browser checks](tests/cowork.cjs) |
| **Content Studio** · Hindi tutorials | Play any of the 13 worked examples in Hindi and follow the highlighted transcript. | [Publisher](ops/studio.cjs) · [Playback checks](tests/guide-library.cjs) |
| **Sarvam Voice Agents** · live Viva | Discuss a failed test in real time. One agent receives the verified run and selected trace steps for any of the 13 algorithms. | [WebSocket relay](server/live-viva.cts) · [Turn-taking](server/turn-gate.cts) · [39 live checks](evidence/voice45-live.md) |
| **Sarvam Dictate** · spoken questions and Viva answers | Speak in English or Hindi, review the editable draft and send it when ready. Numeric inputs stay on Saaras. | [Speech routing](server/main.cts) · [Dictate and replay checks](evidence/dictate-40.md) |
| **Saaras v4** · speech to text | Speak an input in Hindi or English, check the transcript and edit the numbers before running. | [Audio adapter](https://github.com/advaitjha111-spec/PARAKH/blob/cd0c8cfd5972a8e227c0ddcbcb78a4240d795a25/server/main.cts#L216-L225) · [Mock API tests](tests/api.cjs) |
| **Sarvam 105B and 105B Conversations** · language models | Describe a topic or ask about a run. The C++ tutor uses 105B to explain compiler output and selected snapshots. | [Topic selection](https://github.com/advaitjha111-spec/PARAKH/blob/cd0c8cfd5972a8e227c0ddcbcb78a4240d795a25/server/main.cts#L241-L249) · [Tutor](https://github.com/advaitjha111-spec/PARAKH/blob/cd0c8cfd5972a8e227c0ddcbcb78a4240d795a25/server/tutor.cjs#L170-L177) · [Live text results](evidence/phase-14-4.md) |
| **Sarvam Prism** · structured decisions | Check a draft against this run for factual errors, omissions and spoilers before displaying it. | [Prism request](https://github.com/advaitjha111-spec/PARAKH/blob/cd0c8cfd5972a8e227c0ddcbcb78a4240d795a25/server/prism.cts#L28-L36) · [Live evaluation](evidence/gargi-18/report.md) |
| **Bulbul v4 Flash** · text to speech | Listen to Gargi or play a translated lesson aloud. | [Speech adapter](https://github.com/advaitjha111-spec/PARAKH/blob/cd0c8cfd5972a8e227c0ddcbcb78a4240d795a25/server/main.cts#L228-L239) · [Mock API tests](tests/api.cjs) |
| **Sarvam Document AI** · image extraction | Read a worksheet photo into editable array and target fields. | [Adapter](server/worksheet.cts) · [Scan a worksheet](#scan-a-worksheet--phase-29) |
| **Mayura v1** · text translation | Translate questions, trace steps, hints, guided examples, saved reports and Gargi replies into ten Indian languages. The original stays visible. | [Adapter](server/mayura.cts) · [Live checks and scope](evidence/phase-27.md) |

**Who decides whether a test fails?** The [JavaScript engine](web/engine.js) compares the candidate with an independent reference. The server repeats that check. Gargi uses [facts from the run](server/tutor-evidence.cjs) and [response checks](server/tutor-review.cjs) to explain the verdict. A generated answer cannot change the grade.

```mermaid
flowchart TD
    A[Typed input] --> C[Student reviews input]
    B[Optional speech via Saaras or Dictate] --> C
    L[Worksheet via Document AI] --> C
    C --> D[Run candidate and independent reference]
    D --> E[Verdict and step replay]
    E --> F[Connected Lab repeats check and saves attempt]
    F --> G[Ask Gargi with the recorded steps]
    G --> H[Sarvam 105B draft and Prism review]
    H --> I[Text reply]
    I --> J[Optional audio via Bulbul]
    I --> K[Mayura translation]
    K --> J
```

<details>
<summary><strong>Earlier Gargi evaluations and their limits</strong></summary>

### Phase 18 · Earlier benchmark

**87 passed, 13 missed.** Phase 18 tested 100 new typed questions in English, Hindi and Hinglish across all 13 challenges. Our target was above 90%. The previous [86/100 evaluation](evidence/gargi-144/report.md) used different questions, so these scores cannot isolate Prism’s effect.

| Input | Answers passing review |
| --- | ---: |
| Passing test | 40 / 48 |
| Bug exposed | 47 / 52 |

Gargi sends draft replies and run evidence to [Sarvam Prism](https://docs.sarvam.ai/api/token-factory/models/sarvam-prism). A rejected draft can be revised. Low confidence or a service error sends it to the existing reviewer. Protected runs retain their spoiler checks. The algorithm engine decides the grade.

**Question 65** · Gargi identified the left boundary moving from 2 back to 1 at step 12. **Question 55** · It gave the wrong arithmetic mean for a three-item list. We counted that as a miss.

An AI coding assistant graded the first displayed answers against criteria fixed before the live run. Prism reviewed 97 of 100 turns. The remaining three triggered safeguards. These results cover typed tutoring only.

[Read the full review](evidence/gargi-18/report.md) · [Frozen criteria](evidence/gargi-18/plan.json) · [All 13 misses](evidence/gargi-18/misses.json)


### Phase 28 · How well did Gargi answer follow-ups and edge cases?

**86 of 100 first responses passed our internal review.** We tested 26 inputs across all 13 algorithms through the local TypeScript server with live Sarvam calls. The questions included ties, missing targets, follow-ups, invalid steps and attempts to reveal protected answers. All 100 received replies, including 13 guarded fallbacks.

For example, Gargi correctly traced the closest pair back to its original positions. When asked about a nonexistent step 72, she described step 7. The server now checks the recorded step count first. We kept that miss in the score.

[See all 14 misses and results by algorithm](evidence/gargi-28/report.md) · [Questions and scoring criteria](evidence/gargi-28/plan.json) · [First replies and provider calls](evidence/gargi-28/live.jsonl)

The coding assistant wrote and graded these typed questions. The test sets differ across phases, so the scores alone cannot establish an improvement. The benchmark predates the follow-up fixes and does not measure audio quality.

### Phase 34 · Spoken follow-ups

1. Open [First occurrence](https://parakh-lab-wkzo.onrender.com/lab) as a guest. Run `1, 5, 5, 5, 12` with target **5**.
2. Open **Gargi** and turn on **Read replies aloud**. It starts off. Use the microphone or type *“Which position did the search check first?”* You can edit a dictated question before sending it.
3. Ask *“What value was there?”* Gargi should connect **index 2** to the value **5**. Switch to Hindi and ask *“उससे पहले 5 कहाँ है?”* The earlier match is at **index 1**.
4. Use the speaker to pause or resume. Choose **Stop** to end playback. Turning off read-aloud also stops the current reply.

[Review all 100 questions and the eight misses](evidence/gargi-34/report.md). In a local test using live Sarvam APIs, 92 first replies met the rubric across 13 algorithms. That includes five local guard responses. The separate voice check used synthetic microphone input.

</details>

### Hear the algorithm in your language

Open [Guides](https://parakh-lab-wkzo.onrender.com/#/guides), choose the speaker, select a language and press **Play**. Close the menu to follow the algorithm while the narration continues. Use **Pause**, **Resume** or **Stop** on the page. The separate translation icon opens the text view. Choose **Translate** to read without starting audio.

Gargi’s replies also have playback controls. In the Lab, the speaker reads the question and, after a saved run, the selected step. Results explain the expected and actual output. A passing run keeps the correction hidden until you reveal it.

Hindi · Bengali · Tamil · Telugu · Marathi · Gujarati · Kannada · Malayalam · Punjabi · Odia

Speech and translation need the connected app. The offline version still runs the algorithms. These ten languages apply to reading and playback. Microphone input remains Hindi and English.

## What gets saved?

| Where | Data handling |
| --- | --- |
| Browser demo | Practice progress stays in local storage. Clearing site data removes that browser’s saved progress. |
| Guest Lab | [SQLite](server/store.cts) stores attempts under an anonymous session that expires after 30 days. The hosted demo can lose runs sooner when Render sleeps or restarts. If a run disappears, enter the input again. |
| Provider usage | [PostgreSQL](server/quota.cts) stores the aggregate daily call count. The shared UTC daily limit is set by `SARVAM_DAILY_CALLS` (100 by default in the Render blueprint). One answer can require several calls. |
| Sarvam | Speech requests send audio for transcription. Tutor requests can include the question, algorithm, test data, trace and recent exchanges. Playback sends reply text for speech synthesis. Provider data policies apply. |
| C++ beta | The compiler and program run in a browser worker. Use trusted examples and avoid private data. |

GitHub Actions runs `npm run review` on pull requests and pushes to main. To enable manual delivery, store the [Render deploy hook](https://render.com/docs/deploy-hooks) in the GitHub production environment as `RENDER_DEPLOY_HOOK`. Run **PARAKH checks** on main with deploy selected. A passing job requests the tested commit. Verify deployment in Render and run `npm run test:deployed` afterward. Pull requests never deploy.

[Deploy a connected demo on Render](https://render.com/deploy?repo=https://github.com/advaitjha111-spec/PARAKH) · [Free plan limits and setup](docs/HOSTING.md)

## Gargi Viva · Phase 30

### Talk to Gargi

In the [Lab](https://parakh-lab-wkzo.onrender.com/lab), choose guest access or sign in. Open **First occurrence**, enter `5, 5, 5` with target `5` and select **Run test**. The function stops at index 1. The first match is at index 0.

1. Choose **Gargi Viva**, select English, Hindi or Hinglish, then **Talk to Gargi**. Allow microphone access.
2. Explain what you saw. Try pausing after “I think it stopped early” before asking which index was missed. You can interrupt, mute or end the call.
3. Choose **Start viva** for a separate graded exercise. Live conversations are ungraded and last up to two minutes. If voice is unavailable, you can still type your reasoning.

**What we measured.** We tested one two-part output question per algorithm in each language mode through a local server connected to Sarvam. Of 39 calls, 36 returned an answer on the first attempt. Three connection failures succeeded on retry. All 39 final transcripts matched both engine values. Median reply onset was 1.73 seconds after the synthetic student finished. The test measures output recall and pacing. Follow-up questions were often generic, and Hindi replies used some English terms. [Read the transcripts and timing data](evidence/voice45-live.md).

**Privacy and setup.** The live session sends microphone audio, the failed run and selected trace steps to Sarvam. PARAKH keeps the Voice Agents key on the server. The live control appears only when configured. [Set up live practice](docs/VOICE-AGENTS.md).

### Graded Viva

In the [connected Lab](https://parakh-lab-wkzo.onrender.com/lab), find a counterexample on any of the 13 algorithms and choose **Gargi Viva** below the verdict. For example, try First occurrence with `5, 5, 5` and target `5`. Why does the search return index 1 when the first match is at 0?

1. Open **Review input and trace** to inspect the saved case. Choose English, Hindi or Hinglish.
2. Start the viva. Type your reasoning or dictate up to ten seconds with Sarvam Dictate. Review the transcript before sending.
3. Answer a follow-up generated from your explanation. Expand either question to review your own answer.

The server replays the session’s attempt, checks that it failed and supplies its code and trace to Sarvam 105B. Prism independently checks proposed full credit. If the check is inconclusive, compare your answer with the cited step. The step and variable values come directly from the execution engine. Questions and reasoning assessments can be mistaken. They do not change the deterministic verdict or saved progress.

**Phase 44 · Viva feedback** · Follow-up grading now considers your first answer. If Gargi cannot verify a grade, she points you back to a recorded step and its variable values. [Local checks and limits](evidence/gargi-44.md)

One viva can be active per session. Each question expires after 15 minutes. The service sends your answers and run context to Sarvam. Use sample data and keep private details out of answers.

[Assessment logic](server/viva.cts) · [Browser test](tests/viva.cjs) · [Live evaluation](evidence/phase-30.md)

## Scan a worksheet · Phase 29

[Download a sample worksheet](https://raw.githubusercontent.com/advaitjha111-spec/PARAKH/main/docs/parakh-sample.png) for **First occurrence**. In the connected Lab, choose **Scan input** beside **Run test** and select a screenshot or photo of one test case. Check the preview, then choose **Read image**. Sarvam Document AI extracts the first input array and its target. Correct any mistakes and choose **Use these values**. You still control when to press **Run test**.

The sample contains `[-12, -2, -2, 8, 19]` with target `-2`. The code returns index **2**. The first match is at **1**. Replay the trace to see where the search stops.

Use a tightly cropped JPEG, PNG or WebP up to 8 MB. Keep personal information out of the image. The browser converts the preview to JPEG before sending it to the TypeScript server. The server sends it to Sarvam for processing and does not save the image in the attempt database. Closing the dialog cancels local processing, but a job already sent may still complete and consume credits.

### Reviewing spoken and scanned numbers · Phase 43

Use commas or spaces between integers. The Lab accepts Indian-script digits and the minus sign **−**. For speech, try **minus fourteen, zero, twenty one, target zero**. Both **5 do baar** and **two five dalo** produce two copies of 5. Separate adjacent numbers with “comma” when a phrase could also be a compound number. Check the editable preview before applying it. A failed transcription leaves the current test intact.

Translations check the sequence of signed numbers and preserve marked code and arrays. These checks cannot guarantee correct wording. Compare the original if a result seems unexpected. [Local test coverage and limitations](evidence/inputs-43.md)

With Chrome and project dependencies installed, run `node tests/worksheet.cjs` offline or `node tests/worksheet.cjs --hosted` for one billable scan on the public site.

[Live test and limitations](evidence/phase-29.md) · [Extraction adapter](server/worksheet.cts) · [Sarvam Extract API](https://docs.sarvam.ai/api/api-guides-tutorials/document-ai/how-to/extract)

## Run locally

The API, storage layer and verification queue use strict TypeScript. Node 24 runs the .cts files directly. The shared algorithm engine and tutor modules use JavaScript. See the [hosting guide](docs/HOSTING.md) for the separate HTTPS entry point and daily provider cap.

Use Node.js 24 or newer. Chrome is required for the browser checks. SQLite is built into Node. No Docker setup is needed.

```sh
git clone https://github.com/advaitjha111-spec/PARAKH.git
cd PARAKH
npm ci
npm start
```

Open [the connected Lab](http://localhost:4173/lab). Guest mode works without Google or Neon.

<details>
<summary><strong>Dashboard, account storage and Google setup</strong></summary>

### [Your practice dashboard](https://parakh-lab-wkzo.onrender.com/dashboard) · Phase 32

Run a test, open **Dashboard**, then choose **Continue challenge** to pick up your latest input. Once you break the first version of a two-round challenge, Continue opens the revised code. Select a saved counterexample to compare the traces again without adding another attempt.

- **Progress** tracks all 13 algorithms. Each filled segment means you exposed a bug in a required round. Solving a challenge is separate from explaining it in Viva.
- **Practice streak** counts consecutive local calendar days with a submitted test, ending today or yesterday. Changing the activity week leaves the streak unchanged.
- **Recommended practice** prioritizes a different challenge with partial or retry feedback, then unfinished work and related or introductory topics. When every topic is solved, it suggests review.
- **Gargi Viva** shows up to five recent ratings and trace steps. Select one to revisit the run when available. The dashboard keeps ratings, not your spoken or typed answers.
- **Saved counterexamples** lists up to five failing inputs. Signed-in students can reopen any test listed for the current engine revision. Guest history stays in this browser. Older guest entries without inputs still count toward activity but cannot be replayed.

Run `node tests/dashboard.cjs` after setup to check progress, replay, recommendations, streaks and responsive layouts.

### Optional Google sign-in · Phases 31 and 42

Select **Sign in** on the homepage or open a feature to choose **Continue as guest** or **Sign in with Google**. The guest choice lasts for the tab. Use **Profile** to sign in later. Signed-in students can review recent tests, resume a second round and see their latest Viva ratings across devices. Guest work stays separate until you choose **Profile → Import guest tests** and confirm. Only import your own inputs. PARAKH checks the cases again and keeps guest Viva grades separate. Sign out from Profile to return to the browser’s guest history.

- Create a Google Identity Services web client. Authorize `http://localhost`, `http://localhost:4173` and your exact HTTPS origin. The popup uses a JavaScript callback.
- Apply [the Postgres migration](db/031-accounts.sql) as a migration owner. Give a dedicated application login schema usage, SELECT and INSERT on all four tables, UPDATE on students and runs, and DELETE on sessions.
- Set `GOOGLE_CLIENT_ID` and a pooled `DATABASE_URL` with TLS verification in the private server environment. Keep `QUOTA_DATABASE_URL` separate. Restart the server. The static demo remains guest-only.
- The [account service](server/accounts.cts) checks the Google token and a single-use nonce. It saves the Google subject, display name, test inputs, verdicts and Viva ratings with trace steps. It stores session token hashes for seven-day sessions. Audio, raw Google credentials and Viva answer text are excluded from account history.
- The dashboard loads up to 5,000 recent runs, loads older saved attempts from Neon on demand, and shows five runs and ten ratings in Profile. Challenge unlocks use all failed cases for the current engine revision. Refresh to see another device’s latest activity.

- If saving fails, **Profile → Retry saving** resends pending tests with their original request IDs. Pending inputs stay in this browser’s local storage until acknowledged. Reconnect with the same account to retry after expiry. Clearing browser storage removes unsent work.
- Google loads only when you select it. If account storage is offline, you can continue local practice. Saved answers, reveals and Viva grades require a connection. A failed Viva save is labeled and needs a new attempt.

[Phase 42 verification](evidence/persistence-42.md) · [Phase 31 verification and limits](evidence/phase-31.md)

**Check the server** · [Readiness](http://127.0.0.1:4173/readyz) checks SQLite access without making a model call. Keep the server on loopback. Publishing the static site does not deploy the API.

**Enable Gargi** · Copy [.env.example](.env.example) to `.env`, set `SARVAM_API_KEY` and restart the server. Keep the key private. Live calls use credits and may send worksheet images, questions, recent turns, run details or recorded audio to Sarvam. Use sample data.

</details>

### [C++ playground](https://parakh-lab-wkzo.onrender.com/playground) · Phases 33–41

Choose **C++** in the Lab navigation or open the link above. Use guest access or sign in. Replace the starter with your own complete C++17 program. Enter multiline standard input and an optional expected output, then press **Run test** or **Ctrl/⌘ + Enter**. Change the input and rerun. **Stop** terminates the worker.

The first run loads about 29 MB of Clang, linker and standard library assets from PARAKH. The tab keeps those compiler files for repeat runs. Each program uses a fresh browser worker. The server serves an explicit list of files. **Run test** keeps the source, input and output in the tab. Copy your work before leaving. Optional assistance shares data as described below.

<details>
<summary><strong>C++ examples, trace limits and custom test cases</strong></summary>

#### Try a visual trace · Phases 40–41

1. Choose **Try example** beside **Ask Gargi**. It loads a running sum with input `3 -2 5 4` and expected output `10`. **Restore draft** brings back your code and inputs in the same tab.
2. Click **Run test**, then **Trace**. Under **Track on a**, select **i** and press **Play**. Follow the marker from index 0 to 3 as the sum changes from 3 to 1 to 6 to 10.
3. Close the replay and change the last number to 5. Run again. The program returns **11** and the comparison shows why the old prediction fails.
4. Open **Ask Gargi** and use the microphone to ask “Why does the total drop at index one?” Sarvam Dictate prepares a draft. Edit it before sending. If the wording changes, **Use original transcript** restores the raw text.

For your own loop, add `// watch: a, i, sum` after the update, using your variable names. The marker follows an index you select from recorded values. Use it with arrays and integer indices in scope.

#### Listen to a step · Phase 41

On the second snapshot, choose a language and press **Listen to step**. The index has moved to 1, where adding −2 brings the total down from 3 to 1. Compare the caption with the highlighted cell. Pause or resume the voice, or move to another step to stop it.

PARAKH builds a summary from the watched values. Mayura translates it and Bulbul reads it aloud in Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi or Odia. Listening shares the summary, including variable names and values, with Sarvam. The full program stays in the browser unless you send it to Gargi.

**Auto** follows simple array accesses and can label both ends of a midpoint calculation when the recorded values agree. For other expressions choose the index yourself. [See the playback tests and limits](evidence/trace-41.md).

#### Debug your own C++ program

Paste this program into the [playground](https://parakh-lab-wkzo.onrender.com/playground).

```cpp
#include <iostream>
int main() {
    int n, best = 0;
    while (std::cin >> n) {
        if (n > best) best = n;
    }
    std::cout << best;
}
```

1. Type or dictate **-9 -13 -4**. Enter **-4** as your prediction. Review the transcript before running. For spoken numbers you can choose space-separated input.
2. Run the test. The program prints **0**. Select **Listen** to hear the mismatch or a compiler error. You can pause, resume and stop.
3. Choose **Ask Gargi** and type or dictate *“Why did zero survive every comparison?”* Ask a follow-up in English or Hindi. Gargi uses the supplied source and browser report. She cannot execute the program or guarantee a correct explanation. Test her advice.
4. Try initializing the maximum from the first successful read and rerun with the same input. Then try a single value.

#### Trace a C++ run in the browser · Phases 36–38

Choose **Trace** with the same input. Use the arrows or drag the slider to compare two snapshots. Step through the loop and watch `n` change while `best` stays at zero. **Replay** returns to the selected step until you edit or run again. **Ask Gargi about this step** opens an editable suggestion. Only **Send** shares the current and preceding snapshots along with the usual program context.

**Phase 44.1 · C++ follow-ups** · Ask a follow-up on the same step. Gargi receives up to three recent exchanges within a 2,400-character limit. Editing the program or inputs, rerunning, or switching steps clears that context. The server compares the two snapshots and flags some explicit integer claims such as “At step 3, x was 4” when they conflict with the recorded value. After one unsuccessful retry, the tutor points back to the trace. This check cannot verify arbitrary explanations or reconstruct missing execution steps.

Identical simultaneous questions within one session share provider work. The [C++ tutor tests](tests/cpp-tutor.cjs) use simulated replies. Running or tracing code alone makes no Sarvam request.

Trace compiles a temporary instrumented copy. Automatic snapshots work best with initialized numeric values and braced loops in main. To choose locations yourself, put a comment like `// watch: n, best` after a completed statement where both variables are initialized. Manual watches replace automatic ones. Complex syntax can defeat the instrumentation. Use **Run test** to verify the original program.

- Up to 100 snapshots, 10 variables and the first 16 elements per numeric array or vector.
- [C++ regression review](evidence/cpp-36/report.md) · 69 to 93 correct first replies on the same 100 cases. This measures repeat performance on known questions.
- [Step conversations](evidence/cpp-36/step-review.md) · six live replies across three new programs.
- Run `npm run test:sandbox` for local compiler, trace, navigation and privacy checks.

#### Multiple test cases · Phase 39

Try this with the maximum program above. For the first case use `1 8 3` and predict `8`. Add `-9 -13 -4` and predict `-4`. The second case exposes the zero initialization. Trace it, fix the starting value and run both again.

Open **Test cases** to copy the editor input and prediction into the first row. Add up to seven more cases and select **Run all**. Each run gets a fresh worker. A blank prediction leaves a case unchecked. Trailing whitespace is ignored. A mismatch shows the first differing line and column. Select **Trace this case** to investigate it, or **Save report** for a local text file containing your code, inputs, predictions, outputs and diagnostics. Review the file before sharing it.

**Privacy and limits.** Dictation sends up to ten seconds of audio to Sarvam. Listen sends up to 400 characters of the selected text. Send in Gargi shares your code, input, prediction, browser report, question and up to three recent exchanges through PARAKH with Sarvam. Remove secrets first. The standalone compiler works without a provider key. Optional speech and tutoring need the integrated server and available quota.

**Sample check.** [13 C++ programs](tests/cpp-samples.cjs) produced **130/130 matching outputs** on the public runner, ten distinct inputs per algorithm checked against the JavaScript reference engine. This measures those executions only. It does not score Gargi or establish that arbitrary submissions are correct. Run `node tests/cpp-samples.cjs` against the local server, or set `CHECK_SITE` to the deployed origin. The [voice test](tests/cpp-voice.cjs) uses synthetic audio and live provider credits.

- Standard headers, batch input and WebAssembly are supported. Use trusted programs. This is a practice tool with no hidden grading, interactive terminal or guaranteed memory isolation.
- Compiler startup has a separate two-minute timeout. Compilation and execution share ten seconds. The editor accepts 16,000 source characters and 8,192 input characters. Output display is capped at 4,096 characters. Expected output ignores trailing whitespace at the end of the whole answer.
- Run locally with `npm start` at [the integrated playground](http://127.0.0.1:4173/playground), or `npm run sandbox` at [the standalone playground](http://127.0.0.1:4174/). Run `npm run test:sandbox` to test both.
- [Compiler license](https://parakh-lab-wkzo.onrender.com/playground/license.txt) · [Third-party notices](https://parakh-lab-wkzo.onrender.com/playground/notices.txt) · [Browser tests](tests/public-cpp.cjs)

</details>

<details>
<summary><strong>Verify the build and run regression tests</strong></summary>

| Command | Coverage |
| --- | --- |
| `npm run typecheck` | Check TypeScript, then bundle and validate the hosted Live Viva worker |
| `npm test` | 69,888 generated cases, 8,265 exhaustive runs, API, recovery, queue, tutor checks and 5,824 generated evidence checks |
| `npm run test:deployed` | Public laptop and phone checks using synthetic attempts without AI calls |
| `node tests/phase28-hosted.cjs --live` | Opt-in public test of Gargi, reply audio, Hindi and Tamil playback. Uses the hosted Sarvam quota. Inspect the printed answers for reasoning quality. |
| `npm run review` | Local tests plus Chrome checks for seven screens, replay, offline use, Gargi, guides and recovery |
| `npm run test:stability` | Trace claims, quota limits, guest recovery and account persistence in disposable PGlite with a simulated identity |
| `npm run test:demo` | Build the site, play the recording in Chrome and verify the report filters |
| `npm run test:backend` | Database readiness, restart persistence and session isolation using a disposable database |
| `npm run test:sandbox` | Custom C++, output comparison, compiler errors, timeout and recovery |
| `npm run build` | Static site in `dist/` |
| `npm run build:offline` | Portable `Open-Parakh.html` with embedded artwork |

These commands require no live Sarvam calls. The [live evaluation runner](tests/tutor-live.cjs) requires explicit opt-in and consumes credits.

</details>


## Build history

<details>
<summary><strong>Phases 1–55 · Implementation notes and test evidence</strong></summary>

- **01–05** · [Starting point](evidence/phase-01.md), [engine and trace model](docs/ENGINE.md), [Blender switch](assets/blender/switch.py) and [rendered keycaps](assets/renders/). Run the Blender script in a fresh scene because it resets the scene.
- **06–12** · [Local API](server/main.cts), [SQLite storage](server/store.cts), verification queue and release checks.
- **13** · [C++ worker](playground/worker.js) and [browser tests](tests/playground.cjs).
- **14–14.4** · [Gargi](evidence/phase-14.md), [follow-ups](evidence/phase-14-1.md), [edge cases](evidence/phase-14-2.md), [evidence review](evidence/phase-14-3.md) and [verification results](evidence/phase-14-4.md).
- **15** · [Backend readiness and restart tests](evidence/phase-15.md) and a [captioned demo](https://advaitjha111-spec.github.io/PARAKH/demo.html).
- **16** · [Strict TypeScript migration](evidence/phase-16.md) for the API, database layer, hosting and verification workers.
- **17** · [Render deployment](render.yaml), [daily provider limits](server/quota.cts) and a verified [live tutoring session](https://parakh-lab-wkzo.onrender.com/lab). [Check server readiness](https://parakh-lab-wkzo.onrender.com/readyz).
- **18** · [Prism review](server/prism.cts), [regression tests](tests/prism.cjs) and [100 graded turns](evidence/gargi-18/report.md).
- **19–21** · Contextual trace questions, spoiler protection and checks against the selected transition. [Suggestion tests](tests/suggestions.cjs)
- **22–25** · Laptop and phone layouts, keyboard access, scroll-driven landing animation and [deployed browser checks](evidence/phase-25.md).
- **26–28** · Inline dictation, [multilingual explanations](evidence/phase-27.md) and [follow-up evaluation](evidence/gargi-28/report.md).
- **29–32** · [Worksheet scanning](evidence/phase-29.md), [Gargi Viva](evidence/phase-30.md), [optional Google sign-in](evidence/phase-31.md) and the practice dashboard.
- **33–35** · Public C++ playground, [spoken replies](evidence/gargi-34/report.md) and questions about student code.
- **36–39** · [C++ answer review](evidence/cpp-36/report.md), variable snapshots, comparisons between steps and [multiple test cases](tests/cases39.cjs).
- **40–42** · [Dictate](evidence/dictate-40.md), [spoken C++ traces](evidence/trace-41.md) and [session recovery](evidence/persistence-42.md).
- **43–45** · [Signed input parsing](evidence/inputs-43.md), [Viva feedback](evidence/gargi-44.md), C++ context and [live voice practice](evidence/voice45-live.md).
- **46** · [Independent review of C++ explanations](evidence/phase-46.md) through Token Factory.

### Phase 46.1 · C++ answer review

Set `PARAKH_CPP_REVIEW=1` in the server environment and restart PARAKH. Use **Ask Gargi** after running a program or selecting a trace step. The reviewer uses the existing `SARVAM_API_KEY`.

When review is enabled, [Sarvam Token Factory](https://docs.sarvam.ai/api/token-factory/models) runs GLM 5.3 Flash for the English draft. Sarvam 105B Conversations can retry a truncated or conflicting draft. DeepSeek V4.1 Flash receives the program, question, recent exchanges, run evidence and draft. It can approve, withhold or propose a correction. Gemma 4 must approve any correction before it reaches the student. The review costs one extra metered call and a proposed correction costs one more. Timeouts and unclear verdicts keep unconfirmed answers out of follow-up history.

Review defaults to on for Render services and off locally. Set `PARAKH_CPP_REVIEW=0` to disable it. Check `cppReview` at `/api/health` for the configuration. A response from `/api/cpp/ask` with `review` set to `supported` or `corrected` confirms a completed review. Review happens before Hindi translation and relies on the browser’s report. Models can still make mistakes. See the [original review checks](evidence/phase-46.md).

The [Phase 46.1 evaluation](evidence/phase-46-1.md) scored **91/100** on the second set of 100 English C++ questions across 13 algorithms. Six answers contained errors and three had no usable response. The first set scored 62/100. Both ran in Chrome against a local server with live Sarvam calls. The sets used different questions and the grading was manual.

### Phase 47 · Narrated guides

Open [Guides](https://parakh-lab-wkzo.onrender.com/guides), choose a lesson, then select **Listen → Hindi → Play**. Try Closest Pair and listen for the three values at indices 0, 1 and 2. Drag the slider to replay an explanation or choose **Transcript** to read without audio.

All 13 Hindi tutorials ship with timed captions. The [publishing tool](docs/CONTENT-STUDIO.md) uses Bulbul for the English source and Content Studio for Hindi dubbing. Replaying a published track makes no paid API call.

For Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil and Telugu, **Translate** uses Mayura and **Play** uses Bulbul on demand. These options need a configured server key and available quota. Timed captions are available for Hindi only.

Run `npm run test:guides` with Chrome installed to check the published Hindi recordings and all 117 other guide and language combinations with simulated translation and speech responses.

### Phase 48 · Reliability and recovery

**Break the fix** now covers First occurrence, Maximum element, Two sum, Subarray sum count and First negative. After you find a counterexample, try the revised algorithm on a different input. The dashboard remembers your round. If a guest session expires, the Lab can verify a saved first-round counterexample again to restore access.

Gargi checks direct claims about expected results, returned values and recorded variables against the run. Reviewers can still miss mistakes in open-ended language. [Read the local audit](evidence/phase-48.md).

Recent replies, text for playback and unfinished Viva answers may remain in the server’s local SQLite database for up to 15 minutes of use. The server rejects expired entries and clears them during cleanup. Losing that file can end an active conversation. Each worksheet request, including a status check, draws from the hosted allowance.

### Phase 49 · A week of practice with Indus Cowork

The [dashboard](https://parakh-lab-wkzo.onrender.com/dashboard) turns the learner’s progress across 13 topics into a summary they can review before sharing. Cowork proposes seven short exercises. Each imported day opens the matching challenge. A learner who found a bug but struggled to explain it can practise that reasoning again.

This is a manual exchange with a separate Cowork account. The [walkthrough](#plan-a-week-with-indus-cowork) works in an ordinary chat. The [private coach setup](docs/COWORK.md) is optional. A live trial with synthetic progress produced seven assignments that opened in PARAKH. The [import checks](tests/cowork.cjs) cover invalid replies and ensure imported text cannot run as code.

### Phase 50 · Clearer input and plan controls

An edit clears the previous trace. The Lab focuses invalid inputs and offers optional sorting for binary search. The weekly plan collapses its setup after import and lets you cancel a replacement without losing the current week. [Trace checks](tests/trace-edit.cjs) and [dashboard checks](tests/dashboard.cjs) cover these flows.

### Phase 51 · Styling and release checks

The Lab, dialogs and C++ playground now use named color tokens, clearer disabled controls and responsive panel widths. The standard review includes both trace editing and the Cowork workflow. [Release audit](evidence/phase-51.md)

### Phase 52 · Viva grading and voice limits

Gargi checks proposed full credit against the run and the lesson. [Prism](https://docs.sarvam.ai/api/token-factory/models/sarvam-prism) reports a probability and a separate confidence score. PARAKH now checks their relationship. If verification times out or runs out of quota, keep the Viva open and retry the same answer.

The Lab counts a question once even when Gargi makes multiple calls to check it. Each provider call still counts toward the shared daily allowance. [See the checks and limits](evidence/phase-52.md).

### Phase 53 · Student profile

Choose Google sign-in to keep progress across devices or continue as a guest. Open your profile to review recent tests and Viva feedback.

### Phase 54 · Interactive demo

The home page runs two examples through the Lab engine. Each replay draws three positive numbers and tries their negatives. Pause, go back, switch languages or mute the narration. Watching the demo creates no attempts and uses no API quota.

Sarvam Bulbul narrates six steps in English and Hindi. The audio ships with the app. Run `node tests/walkthrough.cjs` with Chrome installed to check both tracks. Only maintainers changing narration need `node ops/narrate-demo.cjs` with FFmpeg and a server-side `SARVAM_API_KEY`. It makes metered calls for missing clips.

### Phase 55 · Faster startup and recovery

The homepage, guided demo and guest Lab can open while the usage database is unavailable. Paid requests still require a successful quota check. A failed check can recover on the next request. The server never retries an uncertain usage increment.

Render prepares the voice worker during the build. Run `npm run typecheck` before starting a hosted instance, or use `npm run build:voice` to regenerate only the worker. If the worker is missing, Live Viva stays off and the Lab remains available. Check `/readyz` for the web server and `liveViva` in `/api/health` for voice configuration.

[Release checks and limitations](evidence/phase-55.md) · [Startup regression test](tests/startup55.cjs)

</details>

### Phases 56–58 · First test, tutor checks and recovery

- **56** · The Lab highlights the next step as you edit, run and compare. Invalid input takes you back to editing. The Profile link follows the header colors as you scroll. The Lab and C++ playground share the PARAKH tab icon. [Browser checks](tests/trace-edit.cjs)
- **57** · Gargi checks more direct claims about outputs, input length, array positions and trace variables against the actual run. The [generated tests](tests/claims48.cjs) compare true and false statements. They measure the guardrails, not the accuracy of entire answers.
- **58** · When the usage service supplies a retry time, Gargi shows how long to wait. You can keep running tests in the meantime. [Hosted recovery checks](tests/hosted.cjs)

### Phases 59 and 62 · The search that stopped too soon

The code finds a 5 at index 2. There’s another 5 at index 1. Watch the trace, hear the student explain the early return to Gargi, then see the corrected search run in the C++ playground.

Both films include captions and transcripts. Sarvam Bulbul voices the recorded Viva text exchange. The Hindi version translates the conversation.

- Download the [English MP4](https://advaitjha111-spec.github.io/PARAKH/phase62/PARAKH-en.mp4) or [Hindi MP4](https://advaitjha111-spec.github.io/PARAKH/phase62/PARAKH-hi.mp4).
- In the [interactive deck](https://advaitjha111-spec.github.io/PARAKH/phase59/PARAKH-Judges.html), use the arrow keys to move and press **N** for speaker notes.
- The [slides](https://github.com/advaitjha111-spec/PARAKH/tree/gh-pages/phase59) and [films and captions](https://github.com/advaitjha111-spec/PARAKH/tree/gh-pages/phase62) live on GitHub Pages. Run `node tests/phase59.cjs` with Chrome installed to check the public media.

## Credits and project history

PARAKH builds on the PARAKH v2 starter kit. The [baseline](evidence/phase-01.md) documents the starting point. See the [reuse ledger](ops/notices.csv), [Inter license](web/inter-license.txt) and [DM Mono license](web/dm-mono-license.txt).

## Contributors

- **[Advait Jha](https://github.com/advaitjha111-spec)** — Project lead and developer. Directed the learning experience, design and testing of PARAKH.
- **OpenAI Codex** — AI coding assistant. Helped implement features, debug the interface and run regression tests.
