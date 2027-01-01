# ScreenCat bridge audit (before 1.1.2)

Date: 2027-01-01  
Audited source: ScreenCat 1.1.1 on `main` (`tweaks/ScreenCat/tweak.js`, `package.json`, built `packages/screen-cat-1.1.1.json`, `repo.json`).  
jinsb reference: `34306/jinsb` `main` at `f1e25e5ee4fb78f3885a9bccd2a8663400762269` (2.3.2).  
Device evidence: owner log from iPhone Air (`iPhone18,4`), iOS 27.0.1, jinsb 2.3.2. Install and injection succeeded. After enable, the log repeats `ScreenCat image: Error: no method dataWithBase64EncodedString_options:`.

Status meanings:

- **OK**: the call matches jinsb’s bridge rules and, where relevant, a bundled tweak or the device log.
- **broken**: the real bridge cannot resolve the call, or the call does not match the API jinsb actually implements.
- **risky**: the bridge can send the call, but the selector, class, or SpringBoard behaviour is private, guessed, or untested on device.

This audit was written before the 1.1.2 code changes. Device-only behaviour stays untested here.

## How the bridge resolves a script call

| Rule | Evidence |
|---|---|
| `cls("Name")` returns a local class when the name is in `RL_LOCAL_CLASSES`; otherwise a SpringBoard class proxy, or null if SpringBoard has not loaded it. | `jinsb/Bridge.m` `rl_getClass` lines 286–290. `jinsb/RLLocalClasses.h` lines 4–14. |
| Local classes include `NSData`, `NSDate`, and `NSCalendar`. `UIImage`, `UIView`, `UIWindow`, `UIColor`, `UIDevice`, and `UIApplication` are not local. | `jinsb/RLLocalClasses.h` lines 5–14. |
| `obj.foo_bar_(a, b)` turns `_` into `:`. A name that already contains `:` is used as-is. `obj.call("foo:bar:", …)` is the documented form. | `jinsb/Script.m` lines 175–197 and 198–203. `source_template/README.md` tweak.js table. |
| If no candidate selector exists, jinsb still converts only the last `_` and then fails with `no method <that name>`. | `jinsb/Script.m` `selector_for` line 196 (`pick(...) ?: work`) and `send` line 203. |
| A missing method throws into the script. The device error text is exactly that failure. | Device log: `no method dataWithBase64EncodedString_options:`. |
| Structs are flat number arrays. A `CGRect` is `[x, y, width, height]`. A `CGPoint` is `[x, y]`. | `source_template/README.md` Values. `jinsb/Script.m` `from_js` / `to_js` struct cases. KeyboardStyle reads `bounds()` as `f[2]`, `f[3]` (`jinsb/KeyboardStyle.m` line 54). |
| Strings, numbers, arrays, and dictionaries are copied. Other objects stay in the target process. | `source_template/README.md` Values. `jinsb/Bridge.m` import/export. |
| A local `NSData` of at most `0x40000` bytes is copied into SpringBoard when passed as an argument. | `jinsb/Bridge.m` line 420. |
| `whenGone(obj, selector, arg)` works only on a SpringBoard proxy, and the dead-man switch always sends the selector with one integer argument. | `jinsb/TweakRT.m` lines 36–37. `jinsb/Hook.m` `rl_deadman_message` lines 644–648. Bundled scripts use selectors that take one argument: ClearDock `setHidden:`, NoPageDots `setHidden:`, NetHUD `setHidden:` (`tweak_sources/NetHUD/Tweak.x` line 528). |
| `every` / `after` are the script timers. They rest while the display is off. | `jinsb/Script.m` lines 391–403. ClearDock and NoPageDots use `every(5, …)`. |
| A script hook needs a SpringBoard class and an existing method. The device log shows ScreenCat’s hook was installed. | `jinsb/Script.m` lines 362–371. Device log: `-[SBCaptureHardwareButton _captureButtonGestureRecognizerAction:] hooked`. |
| Package install checks SHA-256 of the downloaded package bytes. Max package size is 2 MB. | `jinsb/Sources.m` lines 11 and 175–176. `tools/make_source.py` writes the package with `indent=1` and hashes those bytes. |
| Prefs come from `package.json`. A switch default is stored as a boolean. | `jinsb/Sources.m` `sources_prefs_schema`. `jinsb/Prefs.m` `prefs_get`. `jinsb/Script.m` line 386 returns that value to the script. |

`source_template/README.md` says `cls("Name")` is “a class of SpringBoard”. That sentence is incomplete: `RLLocalClasses.h` keeps value classes local. KeyboardStyle’s image script relies on that split.

## Package, repo, and prefs

| Item | Status | Evidence |
|---|---|---|
| `repo.json` lists `screen-cat` 1.1.1, file `packages/screen-cat-1.1.1.json`, sha256 of the package bytes | OK | Owner report: install checksum OK. Local package is 261266 bytes, no trailing newline, matching `tools/build.py`. |
| Package keys `id`, `name`, `version`, `author`, `description`, `section`, `prefs`, `script` | OK | Same shape as `tools/make_source.py` INDEX plus `prefs` and `script`. |
| Pref kinds `switch`, `slider`, `choice`, `note` | OK | `source_template/README.md` package.json. `tools/make_source.py` KINDS. |
| `enabled`, `resumeAfterInject`, `panic` default false | OK | Matches the safety requirement. Device log shows the tweak started; image errors begin when the cat is shown. |
| `boolPref` uses `pref(key) === true` | OK | Switch values are booleans (`Sources.m` schema). The device reached image loading after enable, so the enable switch was read as on. |
| Choice `cat` options and slider ranges | OK | Schema accepts `choice` options and slider min/max/step. |

## Every Objective-C and bridge call in 1.1.1

### Images

| Call | Where | Status | Evidence |
|---|---|---|---|
| `cls("NSData")` | `tweak.js` 77 | OK | `NSData` is local (`RLLocalClasses.h` line 8, `Bridge.m` 286–288). |
| `dataWithBase64EncodedString_options_(b64, 0)` | `tweak.js` 77 | **broken** | Foundation’s base64 API is the instance initializer `-initWithBase64EncodedString:options:`, not a class method. jinsb’s own image script uses `cls('NSData').alloc().initWithBase64EncodedString_options_(o.data, 0)` (`KeyboardStyle.m` line 46). jinsb’s native icon loader uses `[[NSData alloc] initWithBase64EncodedString:…]` (`Sources.m` line 201). Because the class method is missing, `selector_for` cannot confirm `dataWithBase64EncodedString:options:` and falls back to `dataWithBase64EncodedString_options:` (`Script.m` 196). That is the device error, repeated on every tick. |
| `cls("UIImage").imageWithData_(data)` | `tweak.js` 78 | OK, never reached in 1.1.1 | `UIImage` is not local. The class method takes one argument, so the single trailing `_` becomes `:`. KeyboardStyle uses the same call after the alloc/init decode (`KeyboardStyle.m` line 46). A local `NSData` is copied into the target (`Bridge.m` 420). |
| Image error logged on every failed decode | `tweak.js` 79, called from `applyImage` every tick | **broken** as behaviour | Device log is a flood of the same line. `cachedImage` does not cache failures, so each tick retries. |

### Clock, battery, volume

| Call | Where | Status | Evidence |
|---|---|---|---|
| `cls("NSCalendar").currentCalendar()` | `tweak.js` 97 | OK | `NSCalendar` is local. |
| `component_fromDate_(32, date)` | `tweak.js` 97 | OK | Two arguments. Local `NSCalendar` responds to `component:fromDate:`. `32` is `NSCalendarUnitHour`. Failure is caught and returns 12. |
| `cls("NSDate").date()` | `tweak.js` 97 | OK | `NSDate` is local. |
| `cls("UIDevice").currentDevice()` | `tweak.js` 103 | OK | `UIDevice` is a SpringBoard class. |
| `setBatteryMonitoringEnabled_(true)` | `tweak.js` 104 | risky | Public UIKit API, but SpringBoard battery readings are untested on this device. Wrapped in try/catch. |
| `batteryLevel()`, `batteryState()` | `tweak.js` 105 | risky | Same. No bundled jinsb tweak reads battery from a script. |
| `cls("SpringBoard").sharedApplication()` | `tweak.js` 122 | risky | SpringBoard’s application object. Not used by the bundled script tweaks. Caught. |
| `volumeControl()` | `tweak.js` 122 | risky | Private SpringBoard API. Caught. |
| `respondsToSelector:` | `tweak.js` 128, 144 | OK | Documented message form via `call`. |
| `_getMediaVolumeForIAP`, `volume`, `setVolume:animated:forKeyPress:`, `changeVolumeByDelta:` | `tweak.js` 129–150 | risky | Private volume APIs. Explicit `call("…:")` avoids underscore guessing. Device volume restore is untested. Failures are caught and the lick is skipped if the level cannot be read. |

### Overlay, views, structs

| Call | Where | Status | Evidence |
|---|---|---|---|
| `cls("UIView")`, `cls("UIImageView")`, `alloc`, `initWithFrame_([x,y,w,h])` | several | OK | KeyboardStyle uses the same alloc/init and `CGRect` array (`KeyboardStyle.m` line 55). |
| `setFrame_`, `frame()` | place, particles, island pulse | OK | `CGRect` marshalling is documented. Hello tweak logs `bounds()` as a struct. |
| `setHidden_`, `setAlpha_`, `setUserInteractionEnabled_`, `setBackgroundColor_`, `addSubview_`, `removeFromSuperview`, `setImage_` | several | OK | Standard UIView / UIImageView messages. ClearDock uses `setHidden_`. KeyboardStyle uses `addSubview_` and `removeFromSuperview`. |
| `cls("UIColor").clearColor()` | several | OK | `UIColor` is a SpringBoard class. KeyboardStyle uses `UIColor` factories. |
| `layer()`, `setBorderWidth_`, `setCornerRadius_` | `tweak.js` 191 | OK | `CALayer` messages. KeyboardStyle uses `layer()` setters. |
| `cls("UIApplication").sharedApplication()` | `tweak.js` 325 | OK | Used by MilkyWay and NetHUD. |
| `windowSceneManager()`, `embeddedDisplayWindowScene()` | `tweak.js` 327 | risky | Private SpringBoard scene API. MilkyWay uses the same selectors (`MWPassthroughWindow.m` lines 34–40). Caught; fallback is `initWithFrame_`. |
| `cls("SBFTouchPassThroughWindow")` or `cls("UIWindow")` | `tweak.js` 328 | risky | `SBFTouchPassThroughWindow` is not referenced in jinsb. If the class is missing, `cls` returns null and the script falls back to `UIWindow`. NetHUD uses a plain `UIWindow` (`Tweak.x` line 506). |
| `initWithWindowScene:role:debugName:` | `tweak.js` 330 | risky | Not the initializer NetHUD or MilkyWay use. Those use `initWithWindowScene:` (`NetHUD/Tweak.x` 506, `MWPassthroughWindow.m` 131). The device reached image loading, so some window was created; which initializer ran is unknown. |
| `setFrame:`, `setWindowLevel:` 1990 | `tweak.js` 332–333 | risky | NetHUD sets `windowLevel` to `100000000.0` (`Tweak.x` 508). 1990 may sit under other SpringBoard windows. Untested. |
| `host.addSubview_` directly on the window | `tweak.js` 342 | risky | NetHUD puts content in a root view controller (`Tweak.x` 512–525). Direct window subviews often work, but this is untested here. |
| `host.removeFromSuperview()` | `tweak.js` 288 | risky | A `UIWindow` is not a subview. Hide is the NetHUD recovery path (`setHidden:`). |
| Island band from screen height | `topBand` | risky | NetHUD notes that the Dynamic Island has its own scene (`Tweak.x` 411–412). ScreenCat draws a guessed top-centre rectangle and does not touch the real Island. Visual alignment is untested. |

### Gestures and hooks

| Call | Where | Status | Evidence |
|---|---|---|---|
| `hook("SBCaptureHardwareButton", "_captureButtonGestureRecognizerAction:", …)` | `tweak.js` 453 | OK | Device log shows this exact hook. Script hooks require an existing SpringBoard method (`Script.m` 366–368). |
| Hook calls `orig()` for recognizers whose name does not start with `screencat-` | `tweak.js` 454–457 | OK | Other recognizers keep working. ScreenCat’s own recognizers are handled in the script. |
| `recognizer.name()`, `state()`, `locationInView_(host)` | gesture handlers | OK | `locationInView:` returns a `CGPoint` array. |
| `UITapGestureRecognizer` / `UILongPressGestureRecognizer` / `UIPanGestureRecognizer` `alloc` + `initWithTarget:action:` | `tweak.js` 294–314 | OK | `call` passes the selector with colons. The action argument is a selector string, which `Script.m` `from_js` accepts for type `:`. |
| `setName_`, `setNumberOfTapsRequired_`, `setCancelsTouchesInView_`, `setDelaysTouchesEnded_`, `setMinimumPressDuration_`, `setEnabled_`, `addGestureRecognizer_` | gesture setup | OK | Standard recognizer messages. |
| `cls("SBCaptureHardwareButton").alloc()` with no `init` | `tweak.js` 356 | risky | The hook is on that class, so the target must be an instance of it. `alloc` without `init` is not how KeyboardStyle creates views (`alloc().initWithFrame_`). Whether an uninitialized target receives the action is untested. |
| RealActionButton hooks `SBActionHardwareButton`, not the capture button | `tweak_sources/RealActionButton/Tweak.x` | OK as context | ScreenCat’s hook class is confirmed by the device log, not by RealActionButton. |

### Timers, prefs, teardown

| Call | Where | Status | Evidence |
|---|---|---|---|
| `pref`, `onPrefs`, `onSwitch`, `log`, `device` | throughout | OK | Documented in `source_template/README.md` and `Script.m` prelude. |
| `every(0.08, tick)` | `showOverlay` / `sync` | OK | Script timers are supported. 0.08 s is above the 0.02 s floor (`Script.m` 394). |
| `whenGone(host, "setHidden:", 1)` | `tweak.js` 336 | OK | Same selector NetHUD registers (`Tweak.x` 528). |
| `whenGone(rec, "setEnabled:", 0)` | gesture setup | OK | Selector takes one argument. |
| `whenGone(view, "removeFromSuperview", 0)` | `tweak.js` 193, 240, 343 | **broken** | Dead-man messages always pass one integer (`Hook.m` 648). `removeFromSuperview` takes no argument. Bundled tweaks register `setHidden:` instead. |
| `views()` | not used | OK | ScreenCat does not call `views`. |

## Research notes

- Latest jinsb `main` commit at audit time: KeyboardStyle hit-testing fix, version 2.3.2 (`f1e25e5`).
- Script tweaks from sources landed in commit `78fddd2` (“Sources: script tweaks from sources…”).
- Open issues reviewed include #109 and #105 (KeyboardStyle pictures), #112 (`setPref` request), #99 (exceptions that end SpringBoard). None document a `dataWithBase64EncodedString:` class method. KeyboardStyle issue traffic is about pictures, and the shipped script still uses alloc/init.
- Bundled script tweaks ClearDock, LabelFade, and NoPageDots do not load images. The only bundled script that builds a `UIImage` from base64 is KeyboardStyle, and it uses the alloc/init form.
- Themes loads images in native code with `UIImage imageWithContentsOfFile:` (`Themes/Tweak.x` line 47), not from a script.
- Fonts and RealActionButton do not create overlay images.
- NetHUD is the bundled example of a SpringBoard overlay window: foreground application scene, `initWithWindowScene:`, high window level, `hidden = NO`, `whenGone`/`rl_when_app_gone` with `setHidden:`.

## 1.1.2 changes made after this audit

These are source changes. They are not an on-device result.

- Image decode now uses `NSData` `alloc` + `initWithBase64EncodedString:options:`, then `UIImage` `imageWithData:`.
- An image failure is logged once and not retried every tick.
- `whenGone` registrations use `setHidden:` instead of `removeFromSuperview`.
- The overlay window uses `initWithWindowScene:` with an `initWithFrame:` fallback, and window level `100000000`, matching NetHUD’s window setup.
- The gesture target is `alloc().init()`.
- The mock bridge resolves selectors like `Script.m` and rejects the missing `NSData` class method.

Volume, battery, gesture delivery, Island alignment, and whether the cat is visible on the phone remain untested.

## 1.4.0 bridge additions

jinsb reference remains `34306/jinsb` `main` at `f1e25e5` (2.3.2).

| Call | Status | Evidence |
|---|---|---|
| `views("SBHomeGrabberView")` and `views("MTLumaDodgePillView")` | risky | `Script.m` line 311 exposes `views(name)` and lines 384–385 resolve it with `rl_find_views`. The class names come from SpringBoard / MaterialKit, not from a bundled jinsb tweak. If the view is absent, ScreenCat uses a fixed bottom rectangle. Untested on device. |
| `view.frame()` on those views | OK as a read | Struct return is a `CGRect` array. ScreenCat does not call setters on the real grabber. |
| `UIView` `alloc`, `initWithFrame:`, `setFrame:`, `setHidden:`, `layer`, `addSubview:`, `removeFromSuperview` | OK | Already used by ScreenCat overlays and listed in the strict mock. |
| `UILongPressGestureRecognizer` state `1/3/4` and `UIPanGestureRecognizer` `locationInView:` | OK | Same gesture path as 1.2.0. Long-press now carries the cat. |
| Real volume `SBVolumeControl` selectors | OK, gated | Unchanged selectors. Called only when `realVolume` is on. Default provocation draws an overlay and does not change volume. |
| Dynamic Island expansion | approximation | No bundled tweak reads an Island frame. ScreenCat keeps its own top overlay and does not modify the real Island. |
| Status-bar signal view | approximation | The snap uses a ScreenCat overlay labeled in the preview. The real status item is not modified. |

Heap note: 1.3.0 grew about 3.85 MB in the 1.25 h mock run because each dust puff allocated a new `UIImageView` and a `whenGone` record. 1.4.0 reuses a pool of particle views.

## 1.5.0 sprite package

jinsb `Sources.m` rejects a package file larger than 2 MB (`kMaxPackage`). A source `repo.json` may list more than one package, but each package is a separate tweak. A second tweak cannot hand decoded sprites to ScreenCat. Runtime palette swap would need pixel drawing APIs the script bridge does not provide. ScreenCat 1.5.0 therefore stays one package, keeps the existing per-frame decode path, and embeds 3 frames for each new action. The 4-frame sheets stay in the repo for preview.

## What 1.1.2 must change

1. Decode frames with `NSData` `alloc` + `initWithBase64EncodedString:options:`, then `UIImage` `imageWithData:`, matching KeyboardStyle.
2. Log an image failure once and stop retrying every tick.
3. Replace `whenGone(…, "removeFromSuperview", 0)` with `whenGone(…, "setHidden:", 1)`.
4. Create the overlay window with `initWithWindowScene:` and fall back to `initWithFrame:`, matching NetHUD. Keep the `UIWindow` fallback if `SBFTouchPassThroughWindow` is missing.
5. Make the mock bridge resolve selectors the way `Script.m` does, and reject methods the real classes do not have, including the 1.1.1 class-method form.
6. Leave volume, battery, gesture delivery, Island alignment, and on-screen drawing as device tests. The strict mock cannot prove those.
