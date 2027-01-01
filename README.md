# ScreenCat

Animated pixel cat for SpringBoard, packaged as a **jinsb source** (JSON + JavaScript). It is not a Cydia/Sileo `.deb`.

jinsb itself is **not** modified. This repo only publishes a source that jinsb can add.

## Compatibility

- Target: jinsb on **iOS 27.0–27.2.1** (jinsb’s own stated range).
- The owner’s phone is an **iPhone Air on iOS 27.0.1**. That iOS version is inside jinsb’s range. ScreenCat has **not** been run on that phone in this environment.
- Layout uses `device.width` / `device.height`, so it is written for different iPhone sizes, including Dynamic Island and non-Island tops. Island-specific motion is a best-effort overlay, not a private Island API.
- jinsb does not work in LiveContainer. Tweaks run only after **Inject**, and they stop when jinsb is closed or the device resprings.

## Add the source

1. Open jinsb → **Sources** → add:
   ```
   https://hmoodqisii.github.io/ScreenCat
   ```
   or
   ```
   https://hmoodqisii.github.io/ScreenCat/repo.json
   ```
2. Open the ScreenCat source and install **ScreenCat 1.0.0**.
3. Tap **Inject**.
4. Open the ScreenCat tweak settings and turn on **Enable ScreenCat**. The cat stays off until you do that.

Until this branch is merged, GitHub Pages still serves `main` (the old 1.0.0-rc1 source). Testers can also add a raw branch URL only if that host serves `repo.json` with HTTP 200.

## Settings

| Setting | Default | What it does |
|---|---|---|
| Enable ScreenCat | off | Shows the cat |
| Show again after Inject / respring | off | If off, the cat stays hidden after Inject until you enable it again this session |
| Panic Mode | off | Hides ScreenCat immediately |
| Walking speed / Cat size | 2 / 64 | Motion and size |
| Cat color | orange | orange, black, white, calico |
| Accessory | none | beanie, party hat, santa hat |
| Island / top reaction | on | Periodic jump or peek near the top |
| Chase finger | on | Long-press the cat, then drag |
| Sleep at night | on | 10pm–7am, device clock |
| Battery reaction | on | Charge spark / low-battery sit |
| Particles | on | Hearts and zzz |

Triple-tap the cat to hide it. Tap the top-center of the screen 4 times to bring it back.

## Panic Mode and recovery

If the overlay misbehaves:

1. Turn on **Panic Mode** in ScreenCat settings.
2. Or turn off **Enable ScreenCat**.
3. Or switch ScreenCat **off** in jinsb’s Tweaks list.
4. Or uninstall ScreenCat from the source page.
5. Close jinsb from the app switcher, or respring. jinsb removes SpringBoard tweaks when it is closed or after a respring.

Panic Mode only affects ScreenCat. It does not disable other tweaks.

ScreenCat does **not** start the overlay after reboot/respring unless you turned on **Show again after Inject / respring**. jinsb’s own **Inject on launch** is a separate jinsb setting; leave it off if you do not want any tweak to start until you tap Inject.

## Build

```
python3 tools/generate_sprites.py
python3 tools/build.py
python3 tools/qa.py
node tools/mock_runtime.js tweaks/ScreenCat/tweak.js
```

`tools/build.py` writes `packages/screen-cat-1.0.0.json` and sets `repo.json` `sha256` from those exact bytes.

## Checksum bug in 1.0.0-rc1

jinsb hashes the downloaded package file and compares it to `sha256` in `repo.json`.  
The rc1 source listed `85b7b91a04a7a87808257006d8d476a16f2488d49d9ebb805035d7e376adafcd`.  
The published file `packages/screen-cat-1.0.0-rc1.json` hashes to `af7fa1d65d76565dcd3ae42e702a3f71dfdb6dd9a565b60ee342830468e93a85`.

Root cause: the listed hash is the SHA-256 of the JSON **without** the trailing newline. The file that GitHub/Pages actually served **includes** that newline (`json.dumps(..., indent=1)` vs the uploaded file). jinsb hashes the bytes it downloaded, so install failed with “checksum mismatch”.

1.0.0 hashes the exact bytes of the package file that is committed and served.

## What still needs a real iPhone

See `QA.md`. Overlay drawing, taps, Island gestures, battery, and Inject can only be confirmed on device.
