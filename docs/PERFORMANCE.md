# ScreenCat performance harness

This is a **build-mode** test of the real ScreenCat package script against a mock of the jinsb SpringBoard JS bridge. It is not an iPhone, not SpringBoard, and not Instruments.

## How to run

```
python3 tools/build.py
node --expose-gc tests/perf/run.js
```

or:

```
tests/perf/run.sh
```

The run fails if any budget in `tests/perf/budgets.json` is exceeded. Raw output from the last local run is written to `tests/perf/out/last-run.json` (gitignored).

## What is measured

| Scenario | Method |
|---|---|
| Per-tick cost | Virtual clock, 400 ticks × 4 screen sizes, wall-clock time of the real `tick` callback |
| Timer cadence | Real `setInterval(80ms)` for 3 seconds; late if a gap is > 160 ms |
| Long run | Virtual 1.25 hours (56,250 ticks at 80 ms), heap after `--expose-gc` |
| Frame load | Decode every embedded PNG for 5 cats × 98 frames + accessories/particles through the script’s `imageFromBase64` |
| Gestures | Time 1-tap, 2-tap, 5-tap, 4 island taps, long-press + pan |
| Volume stress | Force volume-lick missions, Panic mid-dip, then check exact restore |
| Pref storm | 80 rapid speed/size/cat changes |
| Teardown | Panic, then count live timers and attached mock views |
| Play Mode | 3 virtual minutes on each screen size: stationary time <= 3.0 s, coverage >= 70%, island bumps logged, 5-tap stop, Panic, and disable |

Screen sizes used: SE 375×667, standard 393×852, Pro Max 430×932, Air 420×912. These are layout fixtures, not measured device framebuffers.

## Budgets

| Budget | Value |
|---|---|
| Tick p95 | 1.5 ms |
| Tick max | 8 ms |
| Realtime late-gap ratio | 8% |
| Heap growth over 1.25 h virtual | 25 MB |
| Frame load | 2500 ms |
| Gesture p95 | 2.5 ms |
| Bridge calls per tick | 80 |

These budgets are for this Linux mock. They are not iPhone frame-time budgets.

## Results (measured 2027-01-01, Node v24.24.0, package 1.1.2)

Command: `node --expose-gc tests/perf/run.js`  
Package: `packages/screen-cat-1.1.2.json`

| Test | Result | Measured |
|---|---|---|
| Tick cost iPhone SE | PASS | p95=0.026 ms, max=0.499 ms, n=400 |
| Tick cost standard | PASS | p95=0.017 ms, max=0.045 ms, n=400 |
| Tick cost Pro Max | PASS | p95=0.021 ms, max=0.233 ms, n=400 |
| Tick cost Air | PASS | p95=0.016 ms, max=0.031 ms, n=400 |
| Realtime cadence | PASS | fires=37, expected≈37, lateGaps=0, dropped≈0, elapsed=3000 ms |
| Long run memory | PASS | 1.25 h virtual, heap 5.27→5.44 MB, growth=0.17 MB, max UIImageViews=2 |
| Frame load 5 cats | PASS | 1.3 ms, decoded=496 |
| Gesture latency | PASS | p95=0.125 ms, max=0.125 ms, n=15, 5-tap stop=true |
| Volume save/restore stress | PASS | original=0.4375, final=0.4375, dips=13, Panic mid-dip exercised |
| Rapid pref changes | PASS | 6.3 ms, timers=1, views=3 |
| Panic teardown | PASS | timers=0, attached views=0, hooks=1 |
| Bridge calls per tick | PASS | mean=5.6, max=20 |

12 passed, 0 failed.

### Earlier 1.1.0 baseline (also measured, before the 1.1.1 tick fixes)

| Test | Measured |
|---|---|
| Tick p95 SE / standard / Pro Max / Air | 0.027 / 0.021 / 0.022 / 0.022 ms |
| Bridge calls per tick | mean=9.3, max=24 |
| Long-run heap growth | 0.23 MB |

The mock tick times stayed well under budget both before and after. The useful change is fewer mock bridge calls per tick (9.3 → 5.6 mean).

## Fixes made in ScreenCat 1.1.1

- Battery is read at most once every 12 ticks (~1 s), not on every 80 ms tick.
- The cat image is not sent to SpringBoard again if the animation key did not change.
- Live particles are capped at 6.

jinsb keeps a tweak hook registered after the script stops; the harness allows the original ScreenCat hook and fails if extra hooks appear. Teardown still cancels ScreenCat’s timer and removes its views.

## Mock vs real iPhone

The mock does **not** pay SpringBoard IPC cost. jinsb’s own docs say a hooked call costs about a millisecond. A tick that makes 20 bridge calls could be far more expensive on device than the 0.02 ms measured here.

Still needs device profiling, for example Instruments / a real jinsb log:

- Actual SpringBoard main-thread time per tick
- UIImage decode of the embedded PNGs on device
- Gesture delivery latency through the real recognizer hook
- Volume read/write on iOS 27
- Memory of decoded images in SpringBoard
- Thermal / battery impact of the 80 ms timer
- iPhone Air, SE, and Pro Max layout and Island behaviour

## ملخص عربي

هذا اختبار على الكمبيوتر، مو على الآيفون. يشغّل سكربت ScreenCat الحقيقي على جسر وهمي شبيه بجسر jinsb. النتائج فوق مقاسة فعلياً في هالبيئة. أداء الجهاز الحقيقي، والجزيرة، والصوت، والذاكرة داخل SpringBoard، تحتاج تجربة على الآيفون وInstruments.
