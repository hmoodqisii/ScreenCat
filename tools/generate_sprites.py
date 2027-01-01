#!/usr/bin/env python3
"""Generate ScreenCat pixel-art frames as separate PNG files.

Each of the five cats gets a full set:
  30 movement frames + 50 action frames
plus extra lick / stretch / lie frames used by the new behaviours.
"""
from __future__ import annotations

from pathlib import Path

from PIL import Image

from action_poses import NEW_ACTIONS, draw_action

ROOT = Path(__file__).resolve().parents[1]
CATS_DIR = ROOT / "assets" / "sprites" / "cats"
ACCESSORIES = ROOT / "assets" / "accessories"
PARTICLES = ROOT / "assets" / "particles"

SCALE = 2
W = H = 32
SRC = 16

BASE = {
    ".": (0, 0, 0, 0),
    "o": (42, 24, 14, 255),
    "f": (236, 146, 52, 255),
    "d": (188, 92, 28, 255),
    "b": (255, 220, 176, 255),
    "e": (255, 255, 255, 255),
    "p": (28, 22, 20, 255),
    "n": (232, 104, 120, 255),
    "w": (255, 250, 244, 255),
    "t": (255, 184, 72, 255),
    "s": (168, 84, 28, 255),
    "h": (255, 196, 120, 255),
    "k": (255, 170, 186, 255),
}

CATS = {
    "orange": BASE,
    "black": {
        **BASE,
        "f": (58, 58, 66, 255), "d": (32, 32, 38, 255), "b": (108, 108, 118, 255),
        "t": (78, 78, 88, 255), "o": (10, 10, 14, 255), "n": (196, 108, 124, 255),
        "s": (40, 40, 48, 255), "h": (92, 92, 102, 255), "k": (210, 140, 156, 255),
    },
    "white": {
        **BASE,
        "f": (242, 242, 246, 255), "d": (188, 188, 198, 255), "b": (255, 255, 255, 255),
        "t": (226, 226, 234, 255), "o": (72, 72, 84, 255), "n": (236, 150, 160, 255),
        "s": (214, 214, 222, 255), "h": (255, 255, 255, 255), "k": (244, 176, 186, 255),
    },
    "luna": {
        **BASE,
        "f": (156, 160, 168, 255), "d": (112, 116, 124, 255), "b": (214, 218, 224, 255),
        "t": (136, 140, 148, 255), "o": (46, 48, 54, 255), "n": (224, 148, 158, 255),
        "w": (252, 252, 254, 255), "s": (124, 128, 136, 255), "h": (188, 192, 200, 255),
        "k": (232, 170, 180, 255),
    },
    "qamar": {
        **BASE,
        "f": (204, 138, 68, 255), "d": (124, 74, 34, 255), "b": (240, 210, 164, 255),
        "t": (176, 110, 52, 255), "o": (52, 30, 14, 255), "n": (224, 118, 126, 255),
        "h": (226, 168, 96, 255), "k": (236, 164, 150, 255), "s": (104, 58, 26, 255),
        "s": (92, 52, 24, 255),
    },
}


def blank():
    return [["." for _ in range(W)] for _ in range(H)]


def put(grid, x, y, ch):
    if 0 <= x < W and 0 <= y < H:
        grid[y][x] = ch


def rect(grid, x, y, w, h, ch):
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            put(grid, xx, yy, ch)


def cat_base(cat, facing="right", pose="stand", frame=0, eyes="open"):
    g = blank()
    bob = 0
    if pose == "walk":
        bob = 1 if frame % 2 else 0
    if pose == "jump":
        bob = -3 if frame in (1, 2, 3) else (-1 if frame in (0, 4) else 0)
    if pose in ("sit", "lick"):
        bob = 3
    if pose in ("sleep", "lie"):
        bob = 5
    if pose == "peek":
        bob = 7
    if pose == "stretch":
        bob = 2

    def outline_box(x, y, w, h):
        for xx in range(x, x + w):
            put(g, xx, y - 1, "o")
            put(g, xx, y + h, "o")
        for yy in range(y, y + h):
            put(g, x - 1, yy, "o")
            put(g, x + w, yy, "o")

    # Connected tail. Secondary motion: the tip lags and sways with the frame.
    sway = (0, 1, 0, -1, -2, -1)[frame % 6]
    tail_y = 18 + bob

    def stroke(points, fill):
        for i in range(len(points) - 1):
            x0, y0 = points[i]
            x1, y1 = points[i + 1]
            steps = max(abs(x1 - x0), abs(y1 - y0), 1)
            for s in range(steps + 1):
                x = int(round(x0 + (x1 - x0) * s / steps))
                y = int(round(y0 + (y1 - y0) * s / steps))
                put(g, x, y, fill)
                put(g, x, y + 1, fill)
                put(g, x + 1, y, fill)

    if facing == "left":
        stroke([(23, tail_y), (26, tail_y - 1), (28, tail_y - 4), (27, tail_y - 8 + sway), (25, tail_y - 11 + sway)], "t")
        put(g, 25, tail_y - 12 + sway, "d")
    elif facing == "right":
        stroke([(8, tail_y), (5, tail_y - 1), (3, tail_y - 4), (4, tail_y - 8 + sway), (6, tail_y - 11 + sway)], "t")
        put(g, 6, tail_y - 12 + sway, "d")
    else:
        stroke([(22, tail_y), (25, tail_y - 2), (26, tail_y - 6 + sway), (24, tail_y - 9 + sway)], "t")

    body_y = 14 + bob
    if pose == "lie":
        body_y = 18
    if pose == "stretch":
        rect(g, 6, body_y, 20, 7, "f")
        rect(g, 8, body_y + 2, 16, 3, "b")
        outline_box(6, body_y, 20, 7)
    else:
        rect(g, 8, body_y, 16, 9, "f")
        rect(g, 10, body_y + 2, 12, 5, "b")
        rect(g, 9, body_y + 1, 14, 1, "h")
        outline_box(8, body_y, 16, 9)

    if cat in ("orange", "qamar"):
        stripe = "s"
        for sx in (11, 15, 19):
            put(g, sx, body_y + 2, stripe)
            put(g, sx, body_y + 3, stripe)
            put(g, sx + 1, body_y + 4, stripe)
        if cat == "qamar":
            put(g, 13, body_y + 5, stripe)
            put(g, 17, body_y + 5, stripe)

    head_y = 4 + bob
    if pose in ("sleep", "lie"):
        head_y = 10
    if pose == "peek":
        head_y = 12
    if pose == "lick":
        head_y = 2
    rect(g, 8, head_y, 16, 10, "f")
    rect(g, 10, head_y + 6, 12, 3, "b")
    outline_box(8, head_y, 16, 10)

    # Ears with pink insides. A one-pixel flick on odd frames.
    flick = 1 if frame % 5 == 0 else 0
    put(g, 8, head_y - 3 - flick, "o")
    put(g, 9, head_y - 3 - flick, "f")
    put(g, 10, head_y - 2 - flick, "f")
    put(g, 9, head_y - 1, "k")
    put(g, 10, head_y - 1, "k")
    put(g, 23, head_y - 3, "o")
    put(g, 22, head_y - 3, "f")
    put(g, 21, head_y - 2, "f")
    put(g, 22, head_y - 1, "k")
    put(g, 21, head_y - 1, "k")
    put(g, 8, head_y - 2, "o")
    put(g, 23, head_y - 2, "o")

    eye_y = head_y + 3
    look = -1 if facing == "left" else (1 if facing == "right" else 0)
    if eyes == "closed" or pose in ("sleep", "lie"):
        for ex in (12, 19):
            put(g, ex, eye_y, "o")
            put(g, ex + 1, eye_y, "o")
    elif eyes == "happy":
        for ex in (12, 19):
            put(g, ex, eye_y, "p")
            put(g, ex + 1, eye_y - 1, "o")
            put(g, ex + 2, eye_y, "p")
    else:
        for ex in (12, 19):
            rect(g, ex, eye_y, 3, 3, "e")
            put(g, ex + 1 + look, eye_y + 1, "p")
            put(g, ex, eye_y, "w")
    put(g, 15, head_y + 7, "n")
    put(g, 16, head_y + 7, "n")
    put(g, 15, head_y + 8, "k")
    if pose == "lick":
        put(g, 15, head_y + 9, "n")
        put(g, 16, min(31, head_y + 10), "n")

    paw = "w" if cat == "luna" else "d"
    leg_y = min(30, body_y + 9)
    if pose in ("sit", "sleep", "lie", "lick"):
        rect(g, 10, leg_y, 3, 2, paw)
        rect(g, 19, leg_y, 3, 2, paw)
    elif pose == "jump":
        stretch = 2 if frame in (2, 3) else 0
        rect(g, 10, min(30, leg_y + stretch), 3, 2, paw)
        rect(g, 19, min(30, leg_y + stretch), 3, 2, paw)
    elif pose == "walk":
        step = frame % 4
        left_off = 1 if step in (0, 1) else 0
        right_off = 1 if step in (2, 3) else 0
        rect(g, 9, min(30, leg_y + left_off), 3, 2, paw)
        rect(g, 14, min(30, leg_y + right_off), 3, 2, paw)
        rect(g, 18, min(30, leg_y + left_off), 3, 2, paw)
        rect(g, 22, min(30, leg_y + right_off), 2, 2, paw)
    elif pose == "stretch":
        rect(g, 4, min(30, leg_y), 3, 2, paw)
        rect(g, 25, min(30, leg_y), 3, 2, paw)
    else:
        rect(g, 10, leg_y, 3, 2, paw)
        rect(g, 14, leg_y, 3, 2, paw)
        rect(g, 18, leg_y, 3, 2, paw)
        rect(g, 22, leg_y, 2, 2, paw)

    if pose == "groom":
        paw_x = 12 if frame % 2 == 0 else 18
        rect(g, paw_x, head_y + 6, 2, 3, "w")
    if pose == "play":
        put(g, 27 if facing != "left" else 4, 20 + (frame % 3), "n")
    if pose == "charge":
        put(g, 27, 6, "t")
        put(g, 28, 8, "t")
        put(g, 27, 10, "t")
    if pose == "peek":
        for y in range(24, 32):
            for x in range(32):
                g[y][x] = "."
    if pose == "struggle":
        kick = 2 if frame % 2 else 0
        rect(g, 8, min(30, leg_y + kick), 3, 2, paw)
        rect(g, 20, min(30, leg_y + (2 - kick)), 3, 2, paw)
        put(g, 11, head_y + 4, "p")
        put(g, 20, head_y + 4, "p")
    if pose == "bored":
        put(g, 12, eye_y + 1, "o")
        put(g, 13, eye_y + 1, "o")
        put(g, 19, eye_y + 1, "o")
        put(g, 20, eye_y + 1, "o")
        put(g, 26, head_y - 2, "n")
    if pose == "fall":
        rect(g, 9, min(30, leg_y + 1), 3, 2, paw)
        rect(g, 20, min(30, leg_y + 1), 3, 2, paw)
    if pose == "land":
        rect(g, 7, min(30, body_y + 8), 18, 3, "f")
        rect(g, 9, min(30, body_y + 10), 4, 2, paw)
        rect(g, 19, min(30, body_y + 10), 4, 2, paw)
    return g


def blank16():
    return [["." for _ in range(SRC)] for _ in range(SRC)]


def put16(grid, x, y, ch):
    if 0 <= x < SRC and 0 <= y < SRC:
        grid[y][x] = ch


def rect16(grid, x, y, w, h, ch):
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            put16(grid, xx, yy, ch)


def downscale_pose(grid32):
    g = blank16()
    for y in range(SRC):
        for x in range(SRC):
            g[y][x] = grid32[y * 2][x * 2]
    return g


def upscale_pose(grid16):
    g = blank()
    for y in range(SRC):
        for x in range(SRC):
            ch = grid16[y][x]
            if ch == ".":
                continue
            for dy in range(2):
                for dx in range(2):
                    put(g, x * 2 + dx, y * 2 + dy, ch)
    return g


def render(grid, palette, cat="orange", frame=0) -> Image.Image:
    img = Image.new("RGBA", (W * SCALE, H * SCALE), (0, 0, 0, 0))
    px = img.load()
    for y in range(H):
        for x in range(W):
            color = palette.get(grid[y][x], (0, 0, 0, 0))
            for dy in range(SCALE):
                for dx in range(SCALE):
                    px[x * SCALE + dx, y * SCALE + dy] = color
    return img


def save(img: Image.Image, path: Path):
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, "PNG", optimize=True)


MOVE = [
    ("walk_right", 6, "walk"),
    ("walk_left", 6, "walk"),
    ("walk_up", 4, "walk"),
    ("walk_down", 4, "walk"),
    ("jump", 6, "jump"),
    ("turn", 4, "stand"),
]
ACT = [
    ("sit", 6, "sit"),
    ("sleep", 8, "sleep"),
    ("groom", 6, "groom"),
    ("play", 6, "play"),
    ("peek", 6, "peek"),
    ("island_jump", 6, "jump"),
    ("happy", 4, "stand"),
    ("chase", 4, "walk"),
    ("charge", 4, "charge"),
]
EXTRA = [
    ("lick", 6, "lick"),
    ("stretch", 6, "stretch"),
    ("lie", 6, "lie"),
    ("struggle", 4, "struggle"),
    ("bored", 4, "bored"),
    ("fall", 4, "fall"),
    ("land", 4, "land"),
]


def facing_for(name, i):
    if name == "walk_left":
        return "left"
    if name == "walk_up":
        return "up"
    if name == "walk_down":
        return "down"
    if name == "turn":
        return "right" if i < 2 else "left"
    if name == "play":
        return "right" if i < 3 else "left"
    return "right"


def accessory_hat(kind: str) -> Image.Image:
    g = blank16()
    if kind == "beanie":
        rect16(g, 4, 1, 8, 3, "n")
        rect16(g, 5, 0, 6, 1, "d")
    elif kind == "party":
        put16(g, 8, 0, "t")
        rect16(g, 7, 1, 3, 1, "n")
        rect16(g, 6, 2, 5, 1, "t")
        rect16(g, 5, 3, 7, 1, "n")
    elif kind == "santa":
        rect16(g, 4, 2, 8, 2, "n")
        put16(g, 11, 1, "w")
        put16(g, 12, 0, "w")
        rect16(g, 4, 4, 8, 1, "w")
    return render(upscale_pose(g), BASE, "orange", 0)


def particle(kind: str) -> Image.Image:
    img = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    px = img.load()
    if kind == "heart":
        pts = [
            (8, 6), (9, 5), (10, 5), (11, 6), (12, 6), (13, 5), (14, 5), (15, 6),
            (7, 7), (16, 7), (7, 8), (16, 8), (8, 9), (15, 9), (9, 10), (14, 10),
            (10, 11), (13, 11), (11, 12), (12, 12),
        ]
        for x, y in pts:
            for dy in range(2):
                for dx in range(2):
                    px[x + dx, y + dy] = (232, 64, 96, 255)
    elif kind == "zzz":
        for i, (x, y) in enumerate([(4, 14), (9, 9), (14, 4)]):
            for dx in range(6):
                px[x + dx, y] = (180, 210, 255, 255)
                px[x + dx, y + 5] = (180, 210, 255, 255)
            px[x + 5 - i, y + 1] = (180, 210, 255, 255)
            px[x + 3, y + 2] = (180, 210, 255, 255)
            px[x + 1 + i, y + 3] = (180, 210, 255, 255)
    else:
        for x, y in [(11, 4), (12, 4), (11, 5), (12, 5), (6, 11), (17, 11), (11, 18), (12, 18)]:
            px[x, y] = (255, 230, 120, 255)
    return img


def icon() -> Image.Image:
    return render(cat_base("orange", "right", "stand", 0, "happy"), BASE, "orange", 0).resize((180, 180), Image.NEAREST)


def main():
    move_count = sum(n for _, n, _ in MOVE)
    act_count = sum(n for _, n, _ in ACT)
    if move_count != 30 or act_count != 50:
        raise SystemExit(f"frame counts wrong: move={move_count} act={act_count}")

    written = 0
    for cat, palette in CATS.items():
        dest = CATS_DIR / cat
        dest.mkdir(parents=True, exist_ok=True)
        for name, count, pose in MOVE + ACT + EXTRA:
            for i in range(count):
                eyes = "happy" if name in ("jump", "play", "happy", "chase", "charge", "island_jump") else "open"
                if name in ("sleep", "lie"):
                    eyes = "closed"
                img = render(cat_base(cat, facing_for(name, i), pose, i, eyes), palette, cat, i)
                save(img, dest / f"{name}_{i:02d}.png")
                written += 1
        for name, count, _en, _ar, _line, _mover in NEW_ACTIONS:
            for i in range(count):
                eyes = "closed" if name.startswith("sleep") or name == "slow_blink" and i in (1, 2) else "open"
                base = cat_base(cat, "left" if name in ("moonwalk", "hop_back") else "right", "stand", i, eyes)
                # Action poses stay authored on 16x16, then lift to the 32x32 cat.
                posed = draw_action(downscale_pose(base), name, i, blank16, put16, rect16)
                img = render(upscale_pose(posed), palette, cat, i)
                save(img, dest / f"{name}_{i:02d}.png")
                written += 1
        # keep a default orange copy at assets/sprites for the original layout
        if cat == "orange":
            for name, count, _pose in MOVE + ACT:
                for i in range(count):
                    src = dest / f"{name}_{i:02d}.png"
                    save(Image.open(src), ROOT / "assets" / "sprites" / f"{name}_{i:02d}.png")

    for kind in ("beanie", "party", "santa"):
        save(accessory_hat(kind), ACCESSORIES / f"{kind}.png")
    for kind in ("heart", "zzz", "spark"):
        save(particle(kind), PARTICLES / f"{kind}.png")
    save(icon(), ROOT / "assets" / "icon.png")
    save(icon(), ROOT / "icon.png")
    print(f"wrote {written} cat frames for {len(CATS)} cats")
    print(f"movement={move_count} action={act_count} extra={sum(n for _, n, _ in EXTRA)} new={sum(c for _, c, *_ in NEW_ACTIONS)}")


if __name__ == "__main__":
    main()
