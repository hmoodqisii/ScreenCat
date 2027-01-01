#!/usr/bin/env python3
"""Generate ScreenCat pixel-art frames as separate PNG files.

Writes:
  assets/sprites/<anim>_<nn>.png          default orange skin, 30 movement + 50 action
  assets/sprites/skins/<skin>/...        palette swaps of the same frames
  assets/accessories/*.png
  assets/particles/*.png
  assets/icon.png
"""
from __future__ import annotations

import os
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SPRITES = ROOT / "assets" / "sprites"
ACCESSORIES = ROOT / "assets" / "accessories"
PARTICLES = ROOT / "assets" / "particles"

SCALE = 3  # 16x16 logical pixels -> 48x48 PNG
W = H = 16

# Palette: . transparent, o outline, f fur, d dark fur, b belly, e eye, p pupil, n nose, w white
ORANGE = {
    ".": (0, 0, 0, 0),
    "o": (48, 28, 16, 255),
    "f": (232, 140, 48, 255),
    "d": (196, 96, 28, 255),
    "b": (255, 214, 160, 255),
    "e": (255, 255, 255, 255),
    "p": (32, 24, 20, 255),
    "n": (232, 96, 112, 255),
    "w": (255, 248, 240, 255),
    "t": (255, 176, 64, 255),
}

SKINS = {
    "orange": ORANGE,
    "black": {
        **ORANGE,
        "f": (52, 52, 58, 255),
        "d": (28, 28, 34, 255),
        "b": (90, 90, 98, 255),
        "t": (70, 70, 78, 255),
        "o": (12, 12, 16, 255),
        "n": (180, 90, 110, 255),
    },
    "white": {
        **ORANGE,
        "f": (236, 236, 240, 255),
        "d": (196, 196, 204, 255),
        "b": (255, 255, 255, 255),
        "t": (220, 220, 228, 255),
        "o": (80, 80, 90, 255),
        "n": (232, 140, 150, 255),
    },
    "calico": {
        **ORANGE,
        "f": (240, 168, 72, 255),
        "d": (48, 40, 36, 255),
        "b": (255, 236, 210, 255),
        "t": (210, 90, 40, 255),
        "o": (40, 24, 16, 255),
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


def cat_base(facing="right", pose="stand", frame=0, eyes="open"):
    g = blank()
    bob = 0
    if pose == "walk":
        bob = 1 if frame % 2 else 0
    if pose == "jump":
        bob = -2 if frame in (1, 2, 3) else (-1 if frame in (0, 4) else 0)
    if pose == "sit":
        bob = 2
    if pose == "sleep":
        bob = 3
    if pose == "peek":
        bob = 4

    # tail
    tail_y = 8 + bob
    if facing == "left":
        put(g, 13, tail_y, "t")
        put(g, 14, tail_y - 1 - (frame % 2), "t")
        put(g, 14, tail_y - 2 - (frame % 2), "d")
    elif facing == "right":
        put(g, 2, tail_y, "t")
        put(g, 1, tail_y - 1 - (frame % 2), "t")
        put(g, 1, tail_y - 2 - (frame % 2), "d")
    else:
        put(g, 12, tail_y, "t")
        put(g, 13, tail_y - 1, "d")

    body_y = 7 + bob
    # body
    rect(g, 4, body_y, 8, 5, "f")
    rect(g, 5, body_y + 1, 6, 3, "b")
    # outline body
    for x in range(4, 12):
        put(g, x, body_y - 1, "o")
        put(g, x, body_y + 5, "o")
    for y in range(body_y, body_y + 5):
        put(g, 3, y, "o")
        put(g, 12, y, "o")

    # head
    head_y = 2 + bob
    if pose == "sleep":
        head_y = 5
    if pose == "peek":
        head_y = 6
    rect(g, 4, head_y, 8, 5, "f")
    for x in range(4, 12):
        put(g, x, head_y - 1, "o")
        put(g, x, head_y + 5, "o")
    for y in range(head_y, head_y + 5):
        put(g, 3, y, "o")
        put(g, 12, y, "o")

    # ears
    put(g, 4, head_y - 2, "o")
    put(g, 5, head_y - 2, "f")
    put(g, 5, head_y - 1, "f")
    put(g, 10, head_y - 2, "o")
    put(g, 11, head_y - 2, "f")
    put(g, 10, head_y - 1, "f")
    put(g, 4, head_y - 1, "o")
    put(g, 11, head_y - 1, "o")

    # face
    eye_y = head_y + 2
    if eyes == "closed" or pose == "sleep":
        put(g, 6, eye_y, "o")
        put(g, 9, eye_y, "o")
    elif eyes == "happy":
        put(g, 6, eye_y, "p")
        put(g, 9, eye_y, "p")
        put(g, 6, eye_y - 1, "o")
        put(g, 9, eye_y - 1, "o")
    else:
        put(g, 6, eye_y, "e")
        put(g, 9, eye_y, "e")
        look = 0
        if facing == "left":
            look = -1
        elif facing == "right":
            look = 0
        put(g, 6 + look, eye_y, "p")
        put(g, 9 + look, eye_y, "p")
    put(g, 7, head_y + 3, "n")
    put(g, 8, head_y + 3, "n")

    # legs
    leg_y = body_y + 5
    if pose == "sit" or pose == "sleep":
        put(g, 5, leg_y, "d")
        put(g, 10, leg_y, "d")
        put(g, 5, min(15, leg_y + 1), "o")
        put(g, 10, min(15, leg_y + 1), "o")
    elif pose == "jump":
        stretch = 1 if frame in (2, 3) else 0
        put(g, 5, min(15, leg_y + stretch), "d")
        put(g, 10, min(15, leg_y + stretch), "d")
    elif pose == "walk":
        step = frame % 4
        left_off = 1 if step in (0, 1) else 0
        right_off = 1 if step in (2, 3) else 0
        put(g, 5, min(15, leg_y + left_off), "d")
        put(g, 7, min(15, leg_y + right_off), "d")
        put(g, 9, min(15, leg_y + left_off), "d")
        put(g, 11, min(15, leg_y + right_off), "d")
    else:
        put(g, 5, min(15, leg_y), "d")
        put(g, 7, min(15, leg_y), "d")
        put(g, 9, min(15, leg_y), "d")
        put(g, 11, min(15, leg_y), "d")

    if pose == "groom":
        paw_x = 6 if frame % 2 == 0 else 9
        put(g, paw_x, head_y + 3, "w")
        put(g, paw_x, head_y + 4, "w")
    if pose == "play":
        put(g, 13 if facing != "left" else 2, 10 + (frame % 3), "n")
    if pose == "charge":
        put(g, 13, 3, "t")
        put(g, 14, 4, "t")
        put(g, 13, 5, "t")
    if pose == "peek":
        # hide lower body
        for y in range(12, 16):
            for x in range(16):
                g[y][x] = "."
    return g


def render(grid, palette) -> Image.Image:
    img = Image.new("RGBA", (W * SCALE, H * SCALE), (0, 0, 0, 0))
    px = img.load()
    for y in range(H):
        for x in range(W):
            color = palette[grid[y][x]]
            for dy in range(SCALE):
                for dx in range(SCALE):
                    px[x * SCALE + dx, y * SCALE + dy] = color
    return img


def save(img: Image.Image, path: Path):
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, "PNG")


# 30 movement frames
MOVE = [
    ("walk_right", 6, lambda i: cat_base("right", "walk", i)),
    ("walk_left", 6, lambda i: cat_base("left", "walk", i)),
    ("walk_up", 4, lambda i: cat_base("up", "walk", i)),
    ("walk_down", 4, lambda i: cat_base("down", "walk", i)),
    ("jump", 6, lambda i: cat_base("right", "jump", i, "happy" if i in (2, 3) else "open")),
    ("turn", 4, lambda i: cat_base("right" if i < 2 else "left", "stand", i)),
]

# 50 action frames
ACT = [
    ("sit", 6, lambda i: cat_base("right", "sit", i, "open" if i % 3 else "closed")),
    ("sleep", 8, lambda i: cat_base("right", "sleep", i, "closed")),
    ("groom", 6, lambda i: cat_base("right", "groom", i)),
    ("play", 6, lambda i: cat_base("right" if i < 3 else "left", "play", i, "happy")),
    ("peek", 6, lambda i: cat_base("right", "peek", i)),
    ("island_jump", 6, lambda i: cat_base("right", "jump", i, "happy")),
    ("happy", 4, lambda i: cat_base("right", "stand", i, "happy")),
    ("chase", 4, lambda i: cat_base("right", "walk", i, "happy")),
    ("charge", 4, lambda i: cat_base("right", "charge", i, "happy")),
]


def accessory_hat(kind: str) -> Image.Image:
    g = blank()
    if kind == "beanie":
        rect(g, 4, 1, 8, 3, "n")
        rect(g, 5, 0, 6, 1, "d")
    elif kind == "party":
        put(g, 8, 0, "t")
        rect(g, 7, 1, 3, 1, "n")
        rect(g, 6, 2, 5, 1, "t")
        rect(g, 5, 3, 7, 1, "n")
    elif kind == "santa":
        rect(g, 4, 2, 8, 2, "n")
        put(g, 11, 1, "w")
        put(g, 12, 0, "w")
        rect(g, 4, 4, 8, 1, "w")
    return render(g, ORANGE)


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
    return render(cat_base("right", "stand", 0, "happy"), ORANGE).resize((180, 180), Image.NEAREST)


def main():
    move_count = sum(n for _, n, _ in MOVE)
    act_count = sum(n for _, n, _ in ACT)
    if move_count != 30 or act_count != 50:
        raise SystemExit(f"frame counts wrong: move={move_count} act={act_count}")

    written = []
    for skin, palette in SKINS.items():
        dest_root = SPRITES if skin == "orange" else SPRITES / "skins" / skin
        for name, count, maker in MOVE + ACT:
            for i in range(count):
                img = render(maker(i), palette)
                path = dest_root / f"{name}_{i:02d}.png"
                save(img, path)
                written.append(path)

    for kind in ("beanie", "party", "santa"):
        save(accessory_hat(kind), ACCESSORIES / f"{kind}.png")
    for kind in ("heart", "zzz", "spark"):
        save(particle(kind), PARTICLES / f"{kind}.png")
    save(icon(), ROOT / "assets" / "icon.png")
    save(icon(), ROOT / "icon.png")

    print(f"wrote {len(written)} cat frames ({move_count} movement + {act_count} action) x {len(SKINS)} skins")
    print(f"movement={move_count} action={act_count}")


if __name__ == "__main__":
    main()
