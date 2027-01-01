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

SCALE = 3
W = H = 16

BASE = {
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
    "s": (180, 90, 30, 255),
}

CATS = {
    "orange": BASE,
    "black": {
        **BASE,
        "f": (52, 52, 58, 255), "d": (28, 28, 34, 255), "b": (90, 90, 98, 255),
        "t": (70, 70, 78, 255), "o": (12, 12, 16, 255), "n": (180, 90, 110, 255),
        "s": (36, 36, 42, 255),
    },
    "white": {
        **BASE,
        "f": (236, 236, 240, 255), "d": (196, 196, 204, 255), "b": (255, 255, 255, 255),
        "t": (220, 220, 228, 255), "o": (80, 80, 90, 255), "n": (232, 140, 150, 255),
        "s": (210, 210, 218, 255),
    },
    "luna": {
        **BASE,
        "f": (150, 154, 162, 255), "d": (110, 114, 122, 255), "b": (210, 214, 220, 255),
        "t": (130, 134, 142, 255), "o": (50, 52, 58, 255), "n": (220, 140, 150, 255),
        "w": (250, 250, 252, 255), "s": (120, 124, 132, 255),
    },
    "qamar": {
        **BASE,
        "f": (196, 132, 64, 255), "d": (120, 72, 32, 255), "b": (236, 206, 160, 255),
        "t": (168, 104, 48, 255), "o": (56, 32, 16, 255), "n": (220, 110, 120, 255),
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
        bob = -2 if frame in (1, 2, 3) else (-1 if frame in (0, 4) else 0)
    if pose in ("sit", "lick"):
        bob = 2
    if pose in ("sleep", "lie"):
        bob = 3
    if pose == "peek":
        bob = 4
    if pose == "stretch":
        bob = 1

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
    if pose == "lie":
        body_y = 9
    if pose == "stretch":
        rect(g, 3, body_y, 10, 4, "f")
    else:
        rect(g, 4, body_y, 8, 5, "f")
        rect(g, 5, body_y + 1, 6, 3, "b")
    for x in range(4, 12):
        put(g, x, body_y - 1, "o")
        put(g, x, min(15, body_y + 5), "o")
    for y in range(body_y, min(16, body_y + 5)):
        put(g, 3, y, "o")
        put(g, 12, y, "o")

    if cat == "qamar":
        for sx in (5, 7, 9):
            put(g, sx, body_y + 1, "s")
            put(g, sx, body_y + 2, "s")

    head_y = 2 + bob
    if pose in ("sleep", "lie"):
        head_y = 5
    if pose == "peek":
        head_y = 6
    if pose == "lick":
        head_y = 1
    rect(g, 4, head_y, 8, 5, "f")
    for x in range(4, 12):
        put(g, x, head_y - 1, "o")
        put(g, x, head_y + 5, "o")
    for y in range(head_y, head_y + 5):
        put(g, 3, y, "o")
        put(g, 12, y, "o")

    put(g, 4, head_y - 2, "o")
    put(g, 5, head_y - 2, "f")
    put(g, 5, head_y - 1, "f")
    put(g, 10, head_y - 2, "o")
    put(g, 11, head_y - 2, "f")
    put(g, 10, head_y - 1, "f")
    put(g, 4, head_y - 1, "o")
    put(g, 11, head_y - 1, "o")

    eye_y = head_y + 2
    if eyes == "closed" or pose in ("sleep", "lie"):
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
        look = -1 if facing == "left" else 0
        put(g, 6 + look, eye_y, "p")
        put(g, 9 + look, eye_y, "p")
    put(g, 7, head_y + 3, "n")
    put(g, 8, head_y + 3, "n")
    if pose == "lick":
        put(g, 7, head_y + 4, "n")
        put(g, 8, min(15, head_y + 5), "n")

    paw = "w" if cat == "luna" else "d"
    leg_y = min(15, body_y + 5)
    if pose in ("sit", "sleep", "lie", "lick"):
        put(g, 5, leg_y, paw)
        put(g, 10, leg_y, paw)
    elif pose == "jump":
        stretch = 1 if frame in (2, 3) else 0
        put(g, 5, min(15, leg_y + stretch), paw)
        put(g, 10, min(15, leg_y + stretch), paw)
    elif pose == "walk":
        step = frame % 4
        left_off = 1 if step in (0, 1) else 0
        right_off = 1 if step in (2, 3) else 0
        put(g, 5, min(15, leg_y + left_off), paw)
        put(g, 7, min(15, leg_y + right_off), paw)
        put(g, 9, min(15, leg_y + left_off), paw)
        put(g, 11, min(15, leg_y + right_off), paw)
    elif pose == "stretch":
        put(g, 2, min(15, leg_y), paw)
        put(g, 13, min(15, leg_y), paw)
    else:
        put(g, 5, leg_y, paw)
        put(g, 7, leg_y, paw)
        put(g, 9, leg_y, paw)
        put(g, 11, leg_y, paw)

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
    return render(g, BASE)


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
    return render(cat_base("orange", "right", "stand", 0, "happy"), BASE).resize((180, 180), Image.NEAREST)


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
                img = render(cat_base(cat, facing_for(name, i), pose, i, eyes), palette)
                save(img, dest / f"{name}_{i:02d}.png")
                written += 1
        for name, count, _en, _ar, _line, _mover in NEW_ACTIONS:
            for i in range(count):
                eyes = "closed" if name.startswith("sleep") or name == "slow_blink" and i in (1, 2) else "open"
                base = cat_base(cat, "left" if name in ("moonwalk", "hop_back") else "right", "stand", i, eyes)
                img = render(draw_action(base, name, i, blank, put, rect), palette)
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
