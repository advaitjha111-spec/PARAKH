# Phase 55 · Release audit, 29 December 2026 IST

## What changed

Six recent Render starts took roughly 22–26 seconds from the npm startup message to the listening message. The application logs did not identify the source of every reported 502. The free instance can still sleep. A running application cannot serve a fallback during an upstream outage, so the README links directly to the independent [browser Lab](https://advaitjha111-spec.github.io/PARAKH/#/lab).

The deployment build bundles the voice SDK once. Google token verification loads on first use. The first metered request initializes the quota table, sharing that work across concurrent requests. An inaccessible counter blocks provider calls while the homepage and guest practice stay available. A quota outage on the topic endpoint returns 503 with a retry interval. An exhausted allowance returns 429. Existing origin and session checks remain in place.

## Local verification

- Reproduced the Render install, type check, voice build and production prune in a clean export of the staged files. The same local socket timing probe measured 1,289 ms before the change and 303 ms after pruning. These single Windows samples exclude platform wake time and use fixture credentials.
- Started the pruned hosted server with an unreachable quota database. All 24 concurrent requests across the homepage, readiness, walkthrough script and Lab returned HTTP 200.
- Ran `node tests/startup55.cjs` and `node tests/hosted.cjs`. Covered unavailable storage, later recovery, shared initialization, ambiguous write failure, host validation, voice availability and the daily limit. No metered provider call was sent on quota failure.
- Ran `npm run review` with Chrome, including the engine, replay, sign-in and session recovery, dashboard, Cowork import, localization, worksheets, voice, Viva, C++ execution, accessibility, responsive layouts and demo build. Provider and identity fixtures exercise integration behavior. This audit does not remeasure tutor accuracy or require a personal Google account.
- Checked README file references, opened the GitHub Pages Lab in Chrome and checked the public English video response.

## Dependency and operational limits

The project omits optional native audio dependencies through `.npmrc`. The lockfile audit flags two high-severity entries involving optional `speaker` and its SDK parent. Audits with `--omit=optional` reported zero findings for the installed development and production sets. Reassess before enabling native audio.

Run `npm run typecheck` before hosted startup. Check for the worker build message and the time to listen in Render logs. Verify the homepage, `/readyz`, `/api/health` and a guest run after deployment. A readiness response confirms the web process can answer. It cannot certify third-party availability, available credits or a future cold wake.
