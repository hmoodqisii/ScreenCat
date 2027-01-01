# ScreenCat

Five animated pixel cats for SpringBoard, packaged as a **jinsb source** (JSON + JavaScript). It is not a Cydia/Sileo `.deb`.

jinsb itself is **not** modified. This repo only publishes a source that jinsb can add.

## Cats

| Id | Look | Personality in code |
|---|---|---|
| `orange` | orange | energetic: faster, jumps more |
| `black` | black | calmer, more sitting |
| `white` | white | medium pace |
| `luna` | gray with white paws | slow, often lies down or stretches |
| `qamar` | brown tabby | curious medium pace |

Each cat has its own 30 movement frames and 50 action frames, plus lick / stretch / lie frames.

## Compatibility

- Target: jinsb on **iOS 27.0–27.2.1**.
- Owner device: **iPhone Air, iOS 27.0.1**. That iOS version is inside jinsb’s range. ScreenCat has **not** been run on that phone here.
- Layout uses `device.width` / `device.height`. Island lick uses a top-center overlay; it does not hook or restyle the real Dynamic Island.
- Tweaks run only after **Inject**, and stop when jinsb is closed or the device resprings.

## Add the source

1. jinsb → **Sources** → add `https://hmoodqisii.github.io/ScreenCat`
2. Install **ScreenCat 1.5.0**
3. Tap **Inject**
4. Turn on **Enable ScreenCat**

GitHub Pages serves `main`. This 1.3.0 branch is not on Pages until it is merged. Refresh the source in jinsb after a merge.

Settings labels are bilingual. jinsb draws them from the package and cannot swap the page when **العربية / Arabic** changes. Cat choices include برتقالي، أسود، أبيض، لونا، قمر. **Play Mode / وضع اللعب** keeps the cat moving and bounces it off ScreenCat’s own top overlay. It does not change the real Dynamic Island. Device behavior of 1.3.0 is untested here.

## Gesture map

| Gesture | Result |
|---|---|
| 1 tap on the cat | heart, or a belly-touch reaction if the cat is lying belly-down |
| 2 taps on the cat | short playful burst around the screen |
| 5 taps on the cat | full stop, same idea as Panic Mode |
| 4 taps on the top-center / Island area | show the cat again **only if it was hidden**, not after a 5-tap stop or Panic |
| long-press the cat | carry the cat; it follows the finger, struggles, then slips free and falls |

After a 5-tap full stop or Panic Mode, turn **Enable ScreenCat** off and on (or turn Panic off) to start again. Changing speed or size does **not** restart it.

## Settings

Enable, resume after Inject, Panic, cat, speed, size, accessory, Island lick, volume lick, chase, night sleep, battery, particles.

**Volume lick** is on by default. The cat walks to the left/volume edge, lowers volume by one step, then restores the saved level. Panic, 5-tap stop, disable, and tweak-off all try to restore that saved level. If the volume cannot be read, the lick is skipped.

## Panic Mode and recovery

1. Turn on **Panic Mode**, or tap the cat 5 times.
2. Or turn off **Enable ScreenCat**.
3. Or switch ScreenCat off in jinsb Tweaks, or uninstall it.
4. Close jinsb or respring.

ScreenCat does not show the cat after reboot/respring unless **Show again after Inject / respring** is on.

## Build

```
python3 tools/generate_sprites.py
python3 tools/build.py
python3 tools/qa.py
node tools/mock_runtime.js tweaks/ScreenCat/tweak.js
node --expose-gc tests/perf/run.js
```

Performance method and measured mock results: `docs/PERFORMANCE.md`.
```

## Checksum bug in 1.0.0-rc1

jinsb hashes the downloaded package bytes. rc1 listed `85b7b91a…` which is the JSON **without** the trailing newline. The served file included the newline and hashed to `af7fa1d6…`. Later builds hash the exact bytes written to disk.

## Device testing

See `QA.md`. Volume restore and Island lick need a real iPhone.
