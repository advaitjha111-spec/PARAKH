# Phase 16 · TypeScript and hosting checks

Node.js 24 loads the CommonJS TypeScript files directly. Run `npm ci --ignore-scripts` and `npm run review` with Chrome installed. The API, hosted entry point, verification queue and SQLite store now pass strict checking. The shared browser engine and tutor modules still run as JavaScript. The C++ playground still uses Clang WebAssembly.

## Clean installation results

- Strict TypeScript checks passed. The engine passed 69,888 generated and 8,265 exhaustive cases.
- The API rejected malformed request bodies and invalid provider responses. A duplicate-search run produced a mismatch and was retrieved in its own session.
- Database restart, isolation, simulated database failure, queue recovery and the persistent hosted provider quota passed.
- All 5,824 tutor evidence checks passed. These check recorded facts, not model accuracy.
- Seven routes at five viewport sizes, the landing page at 15 sizes, Gargi interactions, the portable build, custom C++ outputs, invalid C++, timeouts and recovery passed.
- The release build played the demo video and filtered all 100 historical tutor answers correctly.
- The hosted checks used synthetic headers, disposable SQLite and mock Sarvam responses. The migration has not been deployed. No new live model or microphone evaluation was performed.

See [hosting configuration](../docs/HOSTING.md) for the single-instance HTTPS deployment requirements.
