# Phase 37 · Ask about a C++ step

Chrome ran three new programs through local Clang WebAssembly and the local TypeScript server with live Sarvam. Six first responses passed manual review. These small checks cover trace context and follow-ups only. They are separate from the 100-question regression set.

| Selected statement | Explanation | Follow-up |
| --- | --- | --- |
| `sum+=delta` | 11 plus −6 gives 5 | Replacing −6 with +6 gives 17 |
| `a[1]+=a[0]` | 7 plus 13 changes the middle element to 20 | Indices 0 and 2 remain unchanged |
| `mask^=3` | 1010 XOR 0011 gives 1001, or 9 | Repeating XOR restores 10 |

Run `node tests/cpp-step.cjs` for the offline UI checks with a stub provider. Run `node --env-file=.env tests/cpp-step.cjs --live` to use provider credits. The test checks for explicit sending, the selected and previous values, follow-up context and context reset. Grade printed responses manually.
