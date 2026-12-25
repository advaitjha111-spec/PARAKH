# Phase 01 · Scope and baseline

This document describes the original baseline commit. The frontend and artwork were published in a later commit. See the [current setup](../README.md) to run the app.

25 December 2026 IST

The learning objective is to find a failing input and explain the faulty decision on an unfamiliar variant in three attempts, before opening hints.

## What this commit covers

The supplied PARAKH v2 starter kit is prior work. Its ZIP has SHA-256 digest D7A0B47411E1BD92506C35D51ACC2D25CAF82009CFA086F6B4A419FD01368078. See the [reuse ledger](../ops/notices.csv) for source and license status. The starter application, bundled artwork and archive stay outside this public snapshot pending redistribution clearance.

This milestone records the starting point and adds a browser test for seven routes, typed English and Hinglish input, the passing-test solution lock and the first divergence in a failing maximum-element example.

## Reproduce the checks

With Node 24, run npm test in this checkout to verify the completeness of the saved results. This command checks the evidence files only.

To run the browser checks, install Chrome and run npm ci in this checkout. Start the separately supplied v2 baseline with npm start from its own directory. Run npm run test:views here. The browser test defaults to http://127.0.0.1:4173 and accepts TEST_URL for another local port. Use an isolated test instance with an in-memory database and a blank provider key.

The baseline engine and API tests ran with npm test in a clean checkout of the starter baseline on Node 24.22.1. [Test output](baseline.txt) records 64,512 generated checks with zero failures and 7,539 exhaustive small-domain runs. The API tests used mocks. [Chrome results](views.txt) cover 35 route and viewport combinations. Route checks do not establish visual quality, device compatibility or live voice reliability.

## 90-second demo

1. **0–20 seconds** — Ask which index a first-occurrence search should return when there are several copies of the target.
2. **20–45 seconds** — Let the learner choose a sorted input. Ask them to predict the result and run the test.
3. **45–70 seconds** — Compare the expected and returned indices. Replay the first successful comparison and ask which positions remain unexplored.
4. **70–90 seconds** — Ask for a different test that challenges the proposed fix. Record the explanation and number of attempts.
