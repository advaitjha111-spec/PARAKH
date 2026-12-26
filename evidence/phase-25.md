# Phase 25 | Public demo verification

The [live app](https://parakh-lab-wkzo.onrender.com/) passed both Chrome runs at revision [5b7a17d](https://github.com/advaitjha111-spec/PARAKH/commit/5b7a17d48255f9e7bf6f512b08d1eb275663ce5b).

| Check | Laptop 1020 x 615 | Emulated phone 390 x 844 |
| --- | --- | --- |
| Closed switch, pinned animation and scene transition | Pass | Pass |
| Filter to First occurrence and use Surprise me | Pass | Pass |
| Server compares expected 1 with returned 2 | Pass | Pass |
| Open and dismiss the Gargi question panel | Pass | Pass |
| Reload a saved run and jump to the difference at step 4 | Pass | Pass |

Run `npm run test:deployed` with Chrome installed after a Render release. The [test](../tests/deployed.cjs) creates one synthetic attempt per viewport using the array [2, 5, 5, 5, 8] and target 5. It uses fresh browser sessions and omits run identifiers from the report. It checks voice availability and the question panel without requesting a model response or recording audio. The normal local review stays offline from Render.
