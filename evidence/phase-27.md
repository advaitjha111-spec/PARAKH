# Phase 27 | Mayura translation

In the connected Lab, choose Listen beside Gargi, select a language and press Listen for audio or Translate for text. On a narrow display use the speaker icon. The Lab reads the question and the selected step of a saved run. Guides read the example question and step explanations. Hints and Results have their own Listen buttons. After a run, ask Gargi a question and choose Translate reply under its answer. The original stays visible. The offline HTML does not call Sarvam.

## Live checks

On 26 December 2026 the local TypeScript API made real requests to Sarvam using mayura:v1. The First occurrence brief returned HTTP 200 and rendered with the expected script and the negative sentinel intact in Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi and Odia. Hindi and Marathi share a script. These checks establish delivery, not native-speaker review.

For a separate run on [1, 6, 6, 6, 9] with target 6, Gargi explained step 2. The translated Tamil reply kept the step number, index 2 and both mentions of 6. A second anonymous session could not translate the reply. No raw learner questions, answer history or executable program are accepted as free-form input to this endpoint.

The First occurrence browser checks covered a question, a hint after a passing test, a worked guide and a report after a failing test in all ten languages. Initially seven translations wrote numbers differently. The adapter now marks numeric values before translation and rejects altered numbers. All forty combinations then returned translated text with the expected script and numeric values. The ten question recordings played in Chrome and returned non-silent WAV data lasting 6.2 to 8.4 seconds. We tested stopping the audio too. These are sample flows, not a linguistic assessment of all thirteen algorithms.

## Verification

- Run npm run test:mayura:live with a server-side SARVAM_API_KEY and Chrome for ten billable requests.
- Run node tests/mayura.cjs for offline provider fixtures, input validation, script checks, numeric checks, protected snippets and responsive UI checks.
- Translation uses POST /api/translate with a task, hint, guide, session-owned trace, report or recent reply ID, and a target locale. It shares the existing provider quota. Cached results last only for the open dialog.
- POST /api/narrate uses Bulbul v4 Flash with a session-bound translation ticket that expires after 15 minutes. The server reconstructs reports and steps from saved runs. A matching test keeps the fix locked until reveal. Dictation remains English and Hindi.
- For real audio run `node --env-file=.env tests/reading-live.cjs audio`. In a separate minute run `node --env-file=.env tests/reading-live.cjs hint guide report`. Set READING_ONLY to a comma-separated list of locale codes and READ_ALOUD to 1 for selected long recordings. Each new translation and speech request consumes quota.

Additional live Hindi and Tamil playback checks passed for a selected step, guide, report and hint. Guide recordings lasted 26 and 32.3 seconds respectively.
