# ScreenCat QA report

Date: 2027-01-01  
Environment: Linux cloud agent, no iPhone attached.  
PASS means the listed command succeeded here. Device behaviour is UNTESTED.

## Commands

```
python3 tools/generate_sprites.py
python3 tools/build.py
python3 tools/qa.py
node --check tweaks/ScreenCat/tweak.js
node tools/mock_runtime.js tweaks/ScreenCat/tweak.js
```

rc1 live check (before 1.1.0):

```
curl -sL https://hmoodqisii.github.io/ScreenCat/packages/screen-cat-1.0.0-rc1.json | sha256sum
```

## Results

| Test | Result | Evidence |
|---|---|---|
| Five cats, each with 30 movement + 50 action PNG frames | PASS | `tools/qa.py` |
| Extra lick / stretch / lie frames per cat | PASS | generator + QA file checks |
| Luna / Qamar / orange / black / white folders exist | PASS | `assets/sprites/cats/` |
| `repo.json` sha256 matches `packages/screen-cat-1.1.1.json` bytes | PASS | `e67cd275b4b523a73f5ec9c461a4765d51e2593e6b7a2b54a48b40355b843d43` |
| Package under 2 MB | PASS | 261266 bytes |
| Performance harness `node --expose-gc tests/perf/run.js` | PASS | 12/12 mock scenarios; see `docs/PERFORMANCE.md` |
| JS syntax | PASS | `node --check` |
| Mock start / prefs / panic / switch | PASS | `tools/mock_runtime.js` |
| Triple-tap hide removed from script | PASS | QA string check |
| Volume restore function present | PASS | code present; **not** run on iOS |
| rc1 checksum mismatch reproduced | PASS | listed `85b7b91a…`, served `af7fa1d6…` |
| Overlay, personalities, gestures on device | UNTESTED | needs iPhone + jinsb |
| Island lick + overlay pulse | UNTESTED | needs iPhone |
| Volume dip and exact restore | UNTESTED | needs iPhone; depends on SpringBoard volume APIs |
| 5-tap full stop and 4-tap restore rules | UNTESTED | needs iPhone |
| iPhone Air / other sizes | UNTESTED | needs those devices |
| Live Pages install of 1.1.1 | blocked until merge | Pages still serves `main` |

## On-device checklist

1. Install 1.1.1, confirm no checksum error.
2. Inject, enable, switch all five cats.
3. Confirm orange is busier and Luna is slower / lies down.
4. 1 tap heart, 2 taps play, 5 taps full stop. Confirm 4 Island taps do **not** restart after 5 taps.
5. After Inject with resume off, 4 top-center taps can show the cat.
6. Watch Island lick: overlay pulse only, real Island still works.
7. Watch volume lick: volume dips, then returns to the exact previous level. Repeat with Panic during the dip.
8. Speed, size, night, battery, hats, particles.
9. Recovery: Panic, disable, uninstall, close jinsb.

## Extra improvements in 1.1.0

- Fifth cat **Qamar**, a brown tabby
- Per-cat personality speeds and idle weights
- Stretch / lie frames
- Single tap-counter so 2-tap and 5-tap do not fight separate recognizers
- Volume restore on Panic, 5-tap, disable, and tweak off

## Ideas not implemented

- Sound / meow
- Weather
- Multiple cats on screen at once
- Official Dynamic Island Live Activity API
