# ScreenCat QA report

Date: 2027-01-01  
Environment: Linux cloud agent, no iPhone attached.  
Honesty: a PASS below means the listed command succeeded here. Device behaviour is marked UNTESTED.

## Commands

```
python3 tools/generate_sprites.py
python3 tools/build.py
python3 tools/qa.py
node --check tweaks/ScreenCat/tweak.js
node tools/mock_runtime.js tweaks/ScreenCat/tweak.js
python3 - <<'PY'
import hashlib, json, pathlib
repo=json.loads(pathlib.Path('repo.json').read_text())
p=repo['packages'][0]
data=pathlib.Path(p['file']).read_bytes()
print(p['file'], len(data), hashlib.sha256(data).hexdigest(), p['sha256'])
PY
```

Live rc1 investigation (before the new package):

```
curl -sL https://hmoodqisii.github.io/ScreenCat/repo.json
curl -sL https://hmoodqisii.github.io/ScreenCat/packages/screen-cat-1.0.0-rc1.json | sha256sum
```

## Results

| Test | Result | Evidence |
|---|---|---|
| 30 movement PNG frames exist | PASS | `tools/qa.py` counted walk/jump/turn frames |
| 50 action PNG frames exist | PASS | sit/sleep/groom/play/peek/island_jump/happy/chase/charge |
| Extra skin frames, accessories, particles | PASS | generator wrote 4 skins + hats + heart/zzz/spark |
| `repo.json` and package JSON parse | PASS | `tools/qa.py` |
| `sha256` equals package file bytes | PASS | local hash `5a5d719abc35809cf72d9f2ac844ac39d2a022378d960caf87a43135d3f83ff4` for 1.0.0 at build time; re-check after any rebuild |
| Package under jinsb 2 MB limit | PASS | 172009 bytes |
| JS syntax of source and built script | PASS | `node --check` |
| Mock bridge start / prefs / panic / switch | PASS | `node tools/mock_runtime.js` |
| rc1 checksum mismatch reproduced | PASS | listed `85b7b91a…`, served file `af7fa1d6…` |
| rc1 root cause | PASS | listed hash matches package JSON **without** trailing newline; served file includes newline |
| Overlay visible on SpringBoard | UNTESTED | needs iPhone + jinsb Inject |
| Walk / jump / sit / sleep / turn on device | UNTESTED | needs iPhone |
| Triple-tap hide, 4 taps on top to show | UNTESTED | needs iPhone |
| Speed / size sliders | UNTESTED | needs iPhone |
| Different screen sizes / iPhone Air | UNTESTED | needs those devices |
| Panic Mode on device | UNTESTED | needs iPhone |
| No auto-show after reboot unless allowed | UNTESTED | needs iPhone |
| Island jump / chase / night / battery / skins | UNTESTED | needs iPhone |
| Install from live GitHub Pages 1.0.0 | UNTESTED / blocked until merge | Pages currently serves `main` |

## On-device checklist

1. Add the source, install 1.0.0, confirm no checksum error.
2. Inject. Confirm the cat stays hidden until Enable is on.
3. Walk, jump, sit, sleep, turn.
4. Change speed and size.
5. Triple-tap hide; 4 taps on the top-center to show.
6. Panic Mode hides the cat and leaves other tweaks alone.
7. Respring, Inject, confirm the cat stays hidden unless “Show again after Inject” is on.
8. Try iPhone Air and a non-Island phone if available.
9. Optional showcase toggles: Island, chase, night, battery, skins, hats, particles.
10. Recovery: disable, uninstall, close jinsb.

## Ideas not implemented

- Sound / meow
- Weather reactions
- Multiple cats
- Face tracking
- Live Activities / official Dynamic Island API (jinsb scripts draw SpringBoard views; they do not own Island activities)
