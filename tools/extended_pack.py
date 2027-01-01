#!/usr/bin/env python3
"""Extended ScreenCat animation pack.

Draws new actions with the same 32x32 cat, palettes, and scale as generate_sprites.py.
Writes per-frame PNGs for the runtime, one sheet per action, a manifest, a contact sheet,
and a few preview GIFs.
"""
from __future__ import annotations

import json
from pathlib import Path

from PIL import Image

from generate_sprites import CATS, blank, cat_base, put, rect, render, save

ROOT = Path(__file__).resolve().parents[1]
CATS_DIR = ROOT / "assets" / "sprites" / "cats"
SHEET_DIR = ROOT / "assets" / "sprites"
PREVIEW = ROOT / "docs" / "previews"

# name, frames, fps, loop, view, group
EXT_ACTIONS = [
    ("fall_back", 4, 8, False, "side", "fall"),
    ("fall_face", 4, 8, False, "front", "fall"),
    ("slide_floor", 4, 10, False, "side", "fall"),
    ("trip_walk", 4, 10, False, "side", "fall"),
    ("wobble_fall", 4, 8, False, "front", "fall"),
    ("jump_fail", 4, 10, False, "side", "fall"),
    ("fall_height", 4, 8, False, "side", "fall"),
    ("roll_after_fall", 4, 10, False, "side", "fall"),
    ("lie_surprised", 4, 6, False, "side", "fall"),
    ("get_up_slow", 4, 6, False, "side", "fall"),
    ("head_shake_balance", 4, 8, False, "front", "fall"),
    ("sit_unbothered", 4, 6, True, "front", "fall"),
    ("belly_lie", 4, 6, True, "side", "belly"),
    ("belly_stretch", 4, 6, True, "side", "belly"),
    ("belly_head_up", 4, 6, True, "side", "belly"),
    ("belly_head_down", 4, 6, True, "side", "belly"),
    ("belly_sleep", 4, 4, True, "side", "belly"),
    ("belly_ear_twitch", 4, 8, True, "side", "belly"),
    ("belly_tail_swish", 4, 8, True, "side", "belly"),
    ("belly_look", 4, 6, True, "three-quarter", "belly"),
    ("belly_yawn", 4, 6, False, "side", "belly"),
    ("belly_try_up", 4, 6, False, "side", "belly"),
    ("belly_roll_side", 4, 8, False, "side", "belly"),
    ("belly_bored", 4, 5, True, "side", "belly"),
    ("belly_curious", 4, 6, True, "three-quarter", "belly"),
    ("belly_touch_look", 4, 8, False, "three-quarter", "belly_touch"),
    ("belly_touch_ear", 4, 8, False, "side", "belly_touch"),
    ("belly_touch_blink", 4, 6, False, "front", "belly_touch"),
    ("belly_touch_kick", 4, 10, False, "side", "belly_touch"),
    ("belly_touch_puzzled", 4, 6, False, "front", "belly_touch"),
    ("belly_touch_surprise", 4, 8, False, "front", "belly_touch"),
    ("belly_touch_tail", 4, 10, False, "side", "belly_touch"),
    ("belly_touch_grab_hand", 4, 8, False, "three-quarter", "belly_touch"),
    ("belly_touch_away", 4, 8, False, "side", "belly_touch"),
    ("belly_touch_roll", 4, 8, False, "side", "belly_touch"),
    ("belly_touch_annoyed", 4, 6, False, "front", "belly_touch"),
    ("belly_touch_fake_sleep", 4, 5, False, "side", "belly_touch"),
    ("belly_touch_enjoy", 4, 5, True, "side", "belly_touch"),
    ("belly_touch_to_play", 4, 8, False, "side", "belly_touch"),
    ("belly_touch_return", 4, 6, False, "side", "belly_touch"),
    ("play_catch", 4, 10, True, "side", "play"),
    ("play_swat", 4, 10, False, "side", "play"),
    ("play_chase", 4, 10, True, "side", "play"),
    ("play_pounce", 4, 10, False, "side", "play"),
    ("play_back_off", 4, 8, False, "side", "play"),
    ("play_own_tail", 4, 10, True, "side", "play"),
    ("play_tail_bite", 4, 8, False, "side", "play"),
    ("play_roll", 4, 10, True, "side", "play"),
    ("play_jump", 4, 10, False, "side", "play"),
    ("play_stretch", 4, 6, False, "side", "play"),
    ("face_happy", 4, 6, True, "front", "face"),
    ("face_sad", 4, 5, True, "front", "face"),
    ("face_angry", 4, 6, True, "front", "face"),
    ("face_puzzled", 4, 5, True, "front", "face"),
    ("face_fear", 4, 6, True, "front", "face"),
    ("face_sleepy", 4, 4, True, "front", "face"),
    ("face_bored", 4, 4, True, "front", "face"),
    ("face_curious", 4, 6, True, "front", "face"),
    ("face_shy", 4, 5, True, "front", "face"),
    ("face_confident", 4, 5, True, "front", "face"),
    ("face_astonished", 4, 6, True, "front", "face"),
    ("face_half_eye", 4, 4, True, "front", "face"),
    ("face_side_glance", 4, 5, True, "three-quarter", "face"),
    ("face_stare", 4, 4, True, "front", "face"),
    ("sleep_back", 4, 4, True, "front", "misc"),
    ("clean_face", 4, 8, True, "front", "misc"),
    ("wash_ears", 4, 8, True, "front", "misc"),
    ("scratch_head", 4, 8, True, "side", "misc"),
    ("scratch_belly", 4, 8, True, "side", "misc"),
    ("shiver", 4, 12, True, "front", "misc"),
    ("shake_wake", 4, 10, False, "front", "misc"),
    ("leg_stretch", 4, 6, False, "side", "misc"),
    ("slow_walk", 4, 6, True, "side", "misc"),
    ("fast_run", 4, 12, True, "side", "misc"),
    ("jump_spin", 4, 10, False, "front", "misc"),
    ("look_behind", 4, 6, False, "three-quarter", "misc"),
    ("look_up", 4, 6, True, "front", "misc"),
    ("look_down", 4, 6, True, "front", "misc"),
    ("sit_edge", 4, 5, True, "side", "misc"),
    ("hide_peek", 4, 6, False, "front", "misc"),
]

EXT_COUNTS = {name: frames for name, frames, *_ in EXT_ACTIONS}
BELLY_TOUCH = [name for name, *_rest, group in EXT_ACTIONS if group == "belly_touch"]
BELLY_IDLE = [name for name, *_rest, group in EXT_ACTIONS if group == "belly"]


def shift(grid, dx, dy):
    out = blank()
    for y, row in enumerate(grid):
        for x, ch in enumerate(row):
            if ch != ".":
                put(out, x + dx, y + dy, ch)
    return out


def flatten(grid, amount):
    """Squash the cat toward the floor for falls and belly poses."""
    out = blank()
    for y, row in enumerate(grid):
        for x, ch in enumerate(row):
            if ch == ".":
                continue
            ny = min(30, y + amount + (2 if y < 16 else 0))
            put(out, x, ny, ch)
    return out


def face(grid, kind, frame):
    # Front-view eyes from cat_base sit around y=7..9.
    for x in range(12, 22):
        for y in range(7, 10):
            if grid[y][x] in ("e", "p", "w"):
                grid[y][x] = "f"
    if kind == "happy":
        put(grid, 13, 8, "p")
        put(grid, 20, 8, "p")
    elif kind == "sad":
        put(grid, 13, 9, "e")
        put(grid, 20, 9, "e")
        put(grid, 16, 12, "n")
    elif kind == "angry":
        put(grid, 12, 7, "o")
        put(grid, 21, 7, "o")
        put(grid, 14, 8, "p")
        put(grid, 19, 8, "p")
    elif kind == "puzzled":
        put(grid, 13, 8, "e")
        put(grid, 20, 7, "e")
        put(grid, 24, 5, "n")
    elif kind == "fear":
        rect(grid, 12, 7, 2, 3, "e")
        rect(grid, 19, 7, 2, 3, "e")
    elif kind == "sleepy" or kind == "half":
        put(grid, 13, 8, "o")
        put(grid, 14, 8, "o")
        if kind == "half" and frame % 2 == 0:
            put(grid, 20, 8, "e")
            put(grid, 21, 8, "p")
        else:
            put(grid, 20, 8, "o")
            put(grid, 21, 8, "o")
    elif kind == "bored":
        put(grid, 13, 9, "o")
        put(grid, 20, 9, "o")
    elif kind == "curious":
        put(grid, 14, 8, "e")
        put(grid, 21, 8, "e")
        put(grid, 15, 8, "p")
        put(grid, 22, 8, "p")
    elif kind == "shy":
        put(grid, 13, 9, "p")
        put(grid, 20, 9, "p")
        put(grid, 11, 11, "k")
        put(grid, 22, 11, "k")
    elif kind == "confident":
        put(grid, 13, 8, "p")
        put(grid, 20, 8, "p")
        put(grid, 16, 11, "n")
    elif kind == "astonished":
        rect(grid, 12, 7, 3, 3, "e")
        rect(grid, 19, 7, 3, 3, "e")
        put(grid, 16, 12, "n")
    elif kind == "glance":
        put(grid, 12, 8, "p")
        put(grid, 19, 8, "p")
    elif kind == "stare":
        rect(grid, 12, 7, 3, 3, "e")
        rect(grid, 19, 7, 3, 3, "e")
        put(grid, 13, 8, "p")
        put(grid, 20, 8, "p")
    return grid


def belly_body(cat, frame, head="up"):
    g = blank()
    paw = "w" if cat == "luna" else "d"
    # Side view lying on the belly, with padding so ears, tail, and paws stay inside the frame.
    rect(g, 8, 18, 16, 7, "f")
    rect(g, 10, 20, 12, 3, "b")
    for x in range(8, 24):
        put(g, x, 17, "o")
        put(g, x, 25, "o")
    put(g, 7, 20, "o")
    put(g, 24, 20, "o")
    rect(g, 4, 24, 5, 2, paw)
    rect(g, 22, 24, 5, 2, paw)
    head_y = 12 if head == "up" else 16
    rect(g, 18, head_y, 8, 6, "f")
    put(g, 18, head_y - 2, "o")
    put(g, 19, head_y - 2, "f")
    put(g, 24, head_y - 2, "f")
    put(g, 25, head_y - 2, "o")
    if head != "down":
        put(g, 21, head_y + 2, "e")
        put(g, 22, head_y + 2, "p")
    else:
        put(g, 21, head_y + 3, "o")
    put(g, 25, head_y + 3, "n")
    sway = (frame % 3) - 1
    put(g, 6, 16 + sway, "t")
    put(g, 4, 14 + sway, "t")
    put(g, 3, 12 + sway, "d")
    if cat in ("orange", "qamar"):
        put(g, 12, 19, "s")
        put(g, 15, 19, "s")
    return g


def fallen_body(cat, frame, face_down=False):
    g = blank()
    paw = "w" if cat == "luna" else "d"
    rect(g, 7, 16, 18, 8, "f")
    rect(g, 9, 18, 14, 4, "b")
    rect(g, 10, 10, 10, 7, "f")
    put(g, 11, 8, "o")
    put(g, 18, 8, "o")
    if face_down:
        put(g, 13, 14, "o")
        put(g, 16, 14, "o")
    else:
        put(g, 13, 13, "e")
        put(g, 16, 13, "p")
        put(g, 14, 15, "n")
    rect(g, 6, 23, 3, 2, paw)
    rect(g, 22, 23, 3, 2, paw)
    put(g, 26, 14 - (frame % 2), "t")
    put(g, 28, 12 - (frame % 2), "d")
    if cat in ("orange", "qamar"):
        put(g, 12, 18, "s")
        put(g, 16, 18, "s")
    return g


def draw_ext(cat, name, frame):
    bob = frame % 2
    if name.startswith("face_"):
        g = cat_base(cat, "right", "stand", frame, "open")
        return face(g, name.replace("face_", "").replace("half_eye", "half").replace("side_glance", "glance"), frame)

    if name in ("belly_lie", "belly_stretch", "belly_head_up", "belly_head_down", "belly_sleep",
                "belly_ear_twitch", "belly_tail_swish", "belly_look", "belly_yawn", "belly_try_up",
                "belly_roll_side", "belly_bored", "belly_curious") or name.startswith("belly_touch"):
        head = "down" if name in ("belly_head_down", "belly_sleep", "belly_touch_fake_sleep", "belly_touch_blink") else "up"
        g = belly_body(cat, frame, head)
        if name in ("belly_stretch", "belly_touch_kick"):
            rect(g, 4, 26, 4, 2, "w" if cat == "luna" else "d")
            rect(g, 24, 27, 4, 2, "w" if cat == "luna" else "d")
        if name in ("belly_head_up", "belly_look", "belly_curious", "belly_touch_look", "belly_touch_puzzled"):
            g = shift(g, 0, -1)
            face(g, "curious" if "curious" in name or "look" in name else "puzzled", frame)
        if name in ("belly_head_down", "belly_sleep"):
            face(g, "sleepy", frame)
        if name == "belly_ear_twitch" and frame % 2:
            put(g, 10, 8, "k")
        if name in ("belly_tail_swish", "belly_touch_tail"):
            put(g, 28, 16 + (frame % 3) - 1, "t")
            put(g, 29, 15 + (frame % 3) - 1, "d")
        if name == "belly_yawn" and frame in (1, 2):
            put(g, 16, 18, "n")
            put(g, 17, 19, "n")
        if name == "belly_try_up":
            g = shift(g, 0, -frame)
        if name in ("belly_roll_side", "belly_touch_roll"):
            g = shift(g, frame - 1, 0)
        if name == "belly_bored":
            face(g, "bored", frame)
        if name == "belly_touch_ear" and frame % 2:
            put(g, 22, 7, "k")
        if name == "belly_touch_surprise":
            face(g, "astonished", frame)
        if name == "belly_touch_grab_hand":
            rect(g, 26, 18, 3, 3, "w")
            put(g, 28, 17, "n")
        if name == "belly_touch_away":
            g = shift(g, -frame, 0)
        if name == "belly_touch_annoyed":
            face(g, "angry", frame)
        if name == "belly_touch_fake_sleep":
            face(g, "half" if frame == 3 else "sleepy", frame)
        if name == "belly_touch_enjoy":
            face(g, "happy", frame)
        if name == "belly_touch_to_play":
            g = cat_base(cat, "right", "play", frame, "happy")
        if name == "belly_touch_return":
            g = flatten(cat_base(cat, "right", "lie", frame, "open"), max(0, 3 - frame))
        return g

    if name.startswith("fall_") or name in ("slide_floor", "trip_walk", "wobble_fall", "jump_fail",
                                            "roll_after_fall", "lie_surprised", "get_up_slow",
                                            "head_shake_balance", "sit_unbothered"):
        if name in ("lie_surprised", "slide_floor", "roll_after_fall", "fall_back", "fall_face"):
            g = fallen_body(cat, frame, face_down=(name == "fall_face"))
            if name == "lie_surprised":
                face(g, "astonished", frame)
            if name in ("roll_after_fall", "slide_floor", "fall_back"):
                g = shift(g, frame - 1, 1 if name != "fall_back" else 0)
            return g
        if name == "get_up_slow":
            return fallen_body(cat, frame, False) if frame < 2 else cat_base(cat, "right", "sit", frame, "open")
        if name == "sit_unbothered":
            return cat_base(cat, "right", "sit", frame, "happy")
        if name == "head_shake_balance":
            return shift(cat_base(cat, "right", "stand", frame, "open"), (frame % 3) - 1, 0)
        if name == "wobble_fall":
            return shift(cat_base(cat, "right", "stand", frame, "open"), (frame % 2) * 2 - 1, frame // 2)
        pose = "jump" if name in ("jump_fail", "fall_height") else "walk"
        g = cat_base(cat, "right", pose, frame, "open")
        if name == "fall_back":
            return shift(g, -frame, frame)
        if name == "fall_face":
            return flatten(shift(g, frame, frame), frame)
        if name == "trip_walk":
            return shift(g, frame, 1 if frame > 1 else 0)
        if name == "jump_fail":
            return shift(g, 0, 2 if frame > 1 else -2)
        return shift(g, 0, frame)

    if name.startswith("play_"):
        if name == "play_stretch":
            return cat_base(cat, "right", "stretch", frame, "happy")
        if name == "play_roll":
            return shift(flatten(cat_base(cat, "right", "lie", frame, "happy"), 2), frame - 1, 0)
        if name == "play_jump":
            return cat_base(cat, "right", "jump", frame, "happy")
        if name in ("play_own_tail", "play_tail_bite"):
            g = cat_base(cat, "left" if frame % 2 else "right", "stand", frame, "happy")
            put(g, 6, 16, "t")
            return g
        g = cat_base(cat, "right", "walk" if "chase" in name or "catch" in name else "stand", frame, "happy")
        if name == "play_swat":
            rect(g, 24, 16 - bob, 3, 2, "w" if cat == "luna" else "d")
        if name == "play_pounce":
            g = shift(g, frame, -1 if frame in (1, 2) else 1)
        if name == "play_back_off":
            g = shift(g, -frame, 0)
        if name == "play_catch":
            rect(g, 25, 14 + bob, 2, 2, "n")
        return g

    # misc
    if name == "sleep_back":
        g = flatten(cat_base(cat, "right", "lie", frame, "closed"), 3)
        face(g, "sleepy", frame)
        return g
    if name in ("clean_face", "wash_ears"):
        g = cat_base(cat, "right", "groom", frame, "closed")
        if name == "wash_ears":
            put(g, 10, 8 + bob, "w")
        return g
    if name == "scratch_head":
        g = cat_base(cat, "right", "stand", frame, "closed")
        put(g, 22, 8 + bob, "w" if cat == "luna" else "d")
        return g
    if name == "scratch_belly":
        g = flatten(cat_base(cat, "right", "lie", frame, "open"), 2)
        put(g, 16, 22, "w" if cat == "luna" else "d")
        return g
    if name == "shiver":
        return shift(cat_base(cat, "right", "stand", frame, "fear" and "open"), (frame % 2) * 2 - 1, 0)
    if name == "shake_wake":
        return shift(cat_base(cat, "right", "stand", frame, "open"), (frame % 3) - 1, 0)
    if name == "leg_stretch":
        return cat_base(cat, "right", "stretch", frame, "open")
    if name == "slow_walk":
        return cat_base(cat, "right", "walk", frame, "open")
    if name == "fast_run":
        return shift(cat_base(cat, "right", "walk", frame, "happy"), frame % 2, 0)
    if name == "jump_spin":
        return cat_base(cat, "left" if frame % 2 else "right", "jump", frame, "happy")
    if name == "look_behind":
        return cat_base(cat, "left", "stand", frame, "open")
    if name == "look_up":
        g = cat_base(cat, "right", "stand", frame, "open")
        return shift(g, 0, -1)
    if name == "look_down":
        return shift(cat_base(cat, "right", "stand", frame, "open"), 0, 1)
    if name == "sit_edge":
        return cat_base(cat, "right", "sit", frame, "open")
    if name == "hide_peek":
        g = cat_base(cat, "right", "peek" if frame > 1 else "sit", frame, "open")
        if frame < 2:
            for y in range(18, 32):
                for x in range(32):
                    g[y][x] = "."
        return g
    return cat_base(cat, "right", "stand", frame, "open")


def sheet_for(frames):
    pad = 2
    fw, fh = frames[0].size
    sheet = Image.new("RGBA", (pad + len(frames) * (fw + pad), fh + pad * 2), (0, 0, 0, 0))
    for i, frame in enumerate(frames):
        sheet.alpha_composite(frame, (pad + i * (fw + pad), pad))
    return sheet


def contact_sheet(samples):
    cols = 8
    cell = 68
    rows = (len(samples) + cols - 1) // cols
    sheet = Image.new("RGBA", (cols * cell, rows * cell), (32, 36, 48, 255))
    for i, im in enumerate(samples):
        sheet.alpha_composite(im, ((i % cols) * cell + 2, (i // cols) * cell + 2))
    return sheet


def gif(path, frames):
    pal = [im.convert("P", palette=Image.ADAPTIVE) for im in frames]
    pal[0].save(path, save_all=True, append_images=pal[1:], duration=120, loop=0)


def preview_bg(im):
    bg = Image.new("RGBA", im.size, (32, 36, 48, 255))
    bg.alpha_composite(im)
    return bg


def main():
    manifest = {"frameWidth": 64, "frameHeight": 64, "sheetPadding": 2, "cats": list(CATS), "actions": []}
    samples = []
    written = 0
    for cat, palette in CATS.items():
        dest = CATS_DIR / cat
        sheet_dest = SHEET_DIR / cat
        dest.mkdir(parents=True, exist_ok=True)
        sheet_dest.mkdir(parents=True, exist_ok=True)
        for name, count, fps, loop, view, group in EXT_ACTIONS:
            frames = []
            for i in range(count):
                img = render(draw_ext(cat, name, i), palette, cat, i)
                save(img, dest / f"{name}_{i:02d}.png")
                frames.append(img)
                written += 1
            save(sheet_for(frames), sheet_dest / f"{name}.png")
            if cat == "orange" and len(samples) < 64:
                samples.append(frames[0])
        if cat == "orange":
            gif(PREVIEW / "extended-fall.gif", [preview_bg(Image.open(dest / f"fall_back_{i:02d}.png")) for i in range(4)]
                + [preview_bg(Image.open(dest / f"get_up_slow_{i:02d}.png")) for i in range(4)])
            gif(PREVIEW / "extended-belly.gif", [preview_bg(Image.open(dest / f"belly_lie_{i:02d}.png")) for i in range(4)]
                + [preview_bg(Image.open(dest / f"belly_touch_grab_hand_{i:02d}.png")) for i in range(4)])
            gif(PREVIEW / "extended-faces.gif", [preview_bg(Image.open(dest / f"{face}_{0:02d}.png"))
                                                for face in ("face_happy", "face_sad", "face_angry", "face_curious", "face_sleepy")])
    for name, count, fps, loop, view, group in EXT_ACTIONS:
        manifest["actions"].append({
            "name": name, "frames": count, "fps": fps, "loop": loop, "view": view, "group": group,
            "sheet": "{cat}/" + name + ".png",
        })
    (SHEET_DIR / "manifest.json").write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    save(contact_sheet(samples), PREVIEW / "extended-contact.png")
    print(f"wrote {written} extended frames, {len(EXT_ACTIONS)} actions")


if __name__ == "__main__":
    main()
