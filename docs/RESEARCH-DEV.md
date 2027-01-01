# ScreenCat development-mode research

Date: 2027-01-01  
Scope: what to improve in ScreenCat 1.2.0 without leaving jinsb’s script API or the 2 MB package limit.  
Device note: 1.2.0 roaming has not been retested on the owner’s iPhone Air. This document is research, not a device result.

## What makes a screen pet feel finished

Desktop-pet research and the long-lived pets agree on a short list.

- A pet should be unobtrusive, positive, and simple to understand. Autonomy is pleasant until it becomes unpredictable. ([Michitop paper](https://edwardyi.me/pdf/Michitop_Paper.pdf))
- Bongo Cat stays tolerable because it mostly reacts. Desktop Goose is the opposite: it steals input. Shimeji is charming on a desktop and too large a wanderer for a phone if it covers the workspace. ([pet design notes](https://github.com/ccch1mneyyy/dsh-Go/blob/main/docs/design/pets.md))
- Neko / oneko stays alive with a short idle chain: awake, scratch, wash, yawn, sleep, and a chase only when the cursor moves away. ([crgimenes/neko](https://github.com/crgimenes/neko/blob/a5cc5d58/main.go))
- Shimeji reads because every pose shares one anchor at the feet, walks are a few clear frames, and behaviors have explicit frequencies. ([How to make a Shimeji](https://desktamer.com/blog/how-to-make-a-shimeji/))

Animation principles that still matter at sprite size:

- Squash and stretch: one pixel of compression on a landing is enough to show weight. ([Virtuall, pixel-art animals](https://virtuall.pro/blog/pixel-art-animals), [SpriteGen animation tips](https://spritegen.io/tips/pixel-art-animation-tips/))
- Anticipation: a crouch before a jump. ([pixelart.school](https://pixelart.school/learn/pixel-art-anticipation))
- Secondary motion: tails lag the body, ears swing and settle. A 1–2 pixel delay reads as life; random flapping reads as noise. ([Pixeli secondary motion](https://pixeli.pebbly.space/knowledge/rules/45-secondary-motion), [Neko idle breakdown](https://alienflaky.com/2018/creating-nekos-idle-animation/))
- Idle variation: blink, ear flick, and tail wave on different clocks so the loop does not look mechanical.

Tamagotchi-style pets add readable mood without guilt: a short event face after a tap, a calm idle, sleep as rest rather than punishment. ([mood states](https://little-together.com/blog/virtual-pet-mood-four-state-readable-cue-guide-2026-11-11), [event moods](https://bizachi-dev.gitbook.io/virtual-pet-game-template/pets/mood-and-needs))

## Common complaints

- Taps that land on the pet, or on an invisible overlay, block typing and games. Shimeji’s Ghost Mode exists because of this. Oneko users asked for pass-through for the same reason. ([Shimeji on Google Play](https://play.google.com/store/apps/details?id=com.digitalcosmos.shimeji), [Oneko for iOS thread](https://www.reddit.com/r/jailbreak/comments/1drecbp/release_oneko_for_ios_a_cat_that_follows_your/))
- Several pets, or an overlay that keeps drawing while hidden, show up as battery drain. ([Shimeji review](https://www.appireview.com/com.digitalcosmos.shimeji))
- Constant climbing or the same loop becomes annoying even when the drawing is cute. ([Kawaii Shimeji comments](https://www.appbrain.com/app/kawaii-shimeji-screen-pet/com.shimeji.kawaii.screen.pet))

ScreenCat already defaults off, stops on Panic and 5 taps, and rests with jinsb’s display-off timers. The remaining fit is: do not steal taps outside the cat, keep one cat, and vary idle motion.

## TikTok phone customization

Current customization clips favor one small animated pet, a matching cute palette, and Dynamic Island play, not a screen full of widgets. ([iScreen cute widgets](https://www.iscreenapp.com/blog/cute-aesthetic-widgets), [Dynamic Island pets](https://www.iscreenapp.com/blog/dynamic-island-pets-iphone), [TikTok cat widget search](https://www.tiktok.com/discover/cat-widget-app))

For ScreenCat that means a clearer, more expressive cat, a short reaction when tapped, and an optional livelier preset. It does not mean covering the Island or adding a second pet.

## jinsb re-check

Latest `34306/jinsb` `main` at this research pass is still `f1e25e5` (2.3.2, 2026-12-31). The script API in `source_template/README.md` is unchanged: `cls`, messages, `hook`, `every`, `pref`, `whenGone`, `log`, `device`. No new script audio helper turned up in the repository search.

Useful existing patterns:

- Image decode remains `NSData` `alloc` + `initWithBase64EncodedString:options:`, then `UIImage` `imageWithData:` (`jinsb/KeyboardStyle.m`).
- Overlay windows use `initWithWindowScene:` and a high window level (`tweak_sources/NetHUD/Tweak.x`).
- `SBFTouchPassThroughWindow` is the SpringBoard class meant to let hits fall through empty areas. ScreenCat already prefers it, with `UIWindow` as fallback.
- Script timers already rest while the display is off (`jinsb/Script.m`).

Audio: the script bridge documents no sound API, and the package format ships only `tweak.js`. A sound switch can exist, default off, but playback is deferred until there is a supported way to play a short sound from a script package.

## Prioritized improvements

1. Redraw all five cats at a higher pixel resolution with clearer eyes, ears, tail, shading, Luna’s white paws, and tabby marks for orange and Qamar. Keep every current action name.
2. Soften motion: ease toward the walk target, a small walk bob, and a shadow under the cat.
3. Blink during idle walks, and show the existing heart emote on tap.
4. Footstep dust using the existing spark particle, only while walking and only if particles are on.
5. Pass taps through when the touch is not on the cat. Keep the Island pad active only while the cat is hidden, so the 4-tap recovery still works.
6. Settings presets: Calm, Playful, TikTok. Calm slows roaming. Playful is the current lively default. TikTok raises action frequency and keeps particles on.
7. Keep Panic, 5-tap stop, volume restore, default-off enable, and the alloc/init image path.

## Settings language and Play Mode

jinsb 2.3.2 draws a source tweak’s settings in `PrefsUI.m`. Each row title is `T(r[@"title"])`, and a choice menu shows `T(option)`. The schema comes from the installed package (`sources_prefs_schema` in `Sources.m`). The settings page keeps that schema in `_rows` from `initWithTweak:`. A script runs in SpringBoard and has no call that edits those titles. Changing a switch notifies the script (`onPrefs`), and the settings page does not rebuild its labels from that switch.

So the Arabic control cannot swap the jinsb settings page at runtime. ScreenCat 1.3.0 uses bilingual labels, Arabic cat names in the cat menu, and an `arabic` switch that the script can read. The limitation is also written in the settings note.

Play Mode is a separate switch. It keeps one cat moving, uses the energetic actions, and treats the top band as a bounce zone drawn by ScreenCat. It does not hook the real Dynamic Island.

## Deferred

- Sound playback. No documented jinsb script audio API, and no audio file slot in the package.
- A real Dynamic Island Live Activity. ScreenCat can only draw its own overlay.
- Multiple cats on screen. Battery and tap-blocking complaints argue against it.
- Guilt, hunger meters, or streak punishment.
