# Phase 47 · Publish a narrated guide

**Local integration.** The publish tool runs on the maintainer’s computer. The student opens Guides, selects a lesson, clicks Listen and picks a language. A published lesson shows Sarvam Content Studio above the transcript. Students can play, pause, resume, seek and stop. Other lessons continue to use Mayura and Bulbul when configured. No student action can create a paid dubbing job.

## Check the catalog without spending credits

Run from the release checkout with Node 24 and the dependencies installed.

```powershell
npm.cmd run studio -- plan
npm.cmd run studio -- scripts
npm.cmd run test:studio
```

The 13 source scripts in `.studio/scripts.json` come from the guide titles, input arrays, objectives and explanations. The ten targets come from PARAKH’s translation list. Odia uses `od-IN` in the app and `or-IN` in the [dubbing API](https://docs.sarvam.ai/creative/api/dubbing/how-to/specify-language-codes). The browser tests use synthetic WAV files and simulated signed transfers. Review real language quality before publishing.

## Pilot one guide

Use your local, ignored `.env` with `SARVAM_API_KEY` for a workspace with access to Bulbul and the [Content Studio Dubbing API](https://docs.sarvam.ai/creative/api/dubbing/overview). No separate agent IDs are used. Verify available credits and pricing in Indus. API dubbing with editor flow off is listed at ₹40 per source minute per target on pay-as-you-go. The plan estimates missing recordings at 150 words per minute. It excludes the cost of creating English audio. Your contract and actual durations determine charges.

1. Prepare guide 12, First negative, for Hindi. This calls Bulbul once if there is no cached source. Check the WAV file and the estimate returned for its actual duration.
   ```powershell
   npm.cmd run studio -- prepare 12 hi-IN
   ```
2. Start only after approving the estimated cost. The last argument is the maximum *estimated* rupees for this individual dubbing job. The example allows ₹10. This check is local and cannot enforce a provider billing cap.
   ```powershell
   npm.cmd run studio -- start 12 hi-IN 10
   ```
3. Check periodically until the language appears in `ready`. The tool fetches completed, current WAV and SRT exports only. A completed job can still have pending exports.
   ```powershell
   npm.cmd run studio -- collect 12 hi-IN
   ```
4. Compare `.studio/<guide-id>/preview/hi-IN.wav` and `hi-IN.json` with the source. Check signs, repeated numbers, indices, mathematical comparisons and caption timing. After approval, copy the reviewed pair to the public tutorial directory and restart the server.
   ```powershell
   npm.cmd run studio -- approve 12 hi-IN
   npm.cmd start
   ```
5. Visit [local Guides](http://127.0.0.1:4173/guides) and select First negative. Check Listen → Hindi → Transcript and Play. Publish only approved `tutorials/` files with the site. The Node server serves these assets. The static GitHub Pages build does not run this backend.

## Published library

The release includes 13 Hindi recordings. Each public WAV is a 22,050 Hz mono, 16-bit copy of its studio export. Preserve the original privately. After any audio conversion, update the corresponding JSON duration and SHA-256 digest and run `npm run test:guides`. Verify the actual words separately. For example, the first Closest Pair dub combined the three input numbers into one number. Enumerating the positions in the source makes the values explicit.

The other nine languages use Mayura and Bulbul on demand. The plan command estimates a separate full ten-language dubbing run. It does not report the amount billed for this release.

## Expand safely

For a guide with a pilot, use `remaining` instead of `hi-IN` in prepare, start and collect. For untouched guides use `all`. Always approve each language individually. Each job uses a preset voice with cloning disabled. Source edits change the guide identifier and prevent serving outdated recordings.

Keep `.studio/` private. Job state is stored there to avoid duplicate charges. Never delete job records to retry without checking the provider. If interrupted during upload, inspect the existing job in Indus first. A recorded upload can retry the start operation. A failed or partial job may need intervention before regenerating a failed language. Never share signed upload or download links.
