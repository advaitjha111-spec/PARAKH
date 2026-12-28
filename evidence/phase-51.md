# Phase 51 · Release audit

## Reproduce the local review

Use Node 24 and Chrome. Run `npm ci --include=dev --ignore-scripts` and `npm run review`. The full review passed on Windows on 28 December 2026. The normal test sequence now includes the Cowork handoff and the Lab input-edit check.

- The browser suite exercised navigation, keyboard focus, high contrast, reduced motion, phone and desktop layouts, trace controls, guest recovery and the C++ compiler. It checked deliberately invalid programs, mismatched output and recovery as well as successful runs.
- The storage tests used PGlite for restart, replay, conflict and account isolation checks. A real Google account and a second device remain a separate production check.
- Voice and translation fixtures covered all 13 algorithm contexts and guide combinations. The demo check reads historical grades. This run did not regrade model accuracy or test external Cowork generation.

## Styles

Hallmark sloplint static scans of web/index.html, web/polish.css, web/decision.css and playground/style.css each reported zero failures and zero warnings. Advisory REFLEX findings remain. Browser checks cover a sample of screen sizes.

## Dependency scope

The lockfile includes the Sarvam SDK's optional native speaker driver. A full lockfile audit flags [the speaker advisory](https://github.com/advisories/GHSA-w5fc-gj3h-26rx) and its parent. The tracked .npmrc omits optional dependencies. The local install lacks speaker and the voice worker imports the browser SDK. `npm audit --omit=dev --omit=optional` reported zero findings. Keep optional native audio disabled and recheck after SDK updates.

## Release checks

After deploying the tested revision, verify guest entry, the public playground, guide playback and the hosted voice paths. Confirm the demo links open without a login. Quota, provider availability and human review of explanations still matter.
