"""Distinct pixel poses for ScreenCat's extra actions.

Each action is a short frame sequence. Poses change silhouette, facing,
eyes, paws, or a small prop so the actions are not copies of walk/sit.
"""
from __future__ import annotations

# name, frames, english, arabic, line, movers
# movers travel across the screen while the animation plays.
NEW_ACTIONS = [
    ("roll_over", 4, "Roll over", "يتدحرج", "Rolls onto its side and back.", False),
    ("roll_across", 6, "Roll across", "يتدحرج عبر الشاشة", "Rolls sideways across the screen.", True),
    ("somersault", 6, "Somersault", "شقلبة", "Tucks and flips forward.", True),
    ("belly_up", 4, "Belly up", "على ظهره", "Lies belly-up and paddles.", False),
    ("zoomies", 6, "Zoomies", "ركض مجنون", "Sprints in a burst.", True),
    ("pounce", 4, "Pounce", "ينقض", "Crouches, then springs forward.", True),
    ("tail_chase", 6, "Tail chase", "يطارد ذيله", "Spins after its own tail.", False),
    ("stretch_side", 4, "Side stretch", "تمدد جانبي", "Stretches out to one side.", False),
    ("stretch_up", 4, "Upward stretch", "تمدد للأعلى", "Reaches both paws upward.", False),
    ("knead", 6, "Knead", "يعجن", "Makes biscuits with alternating paws.", False),
    ("yawn", 4, "Yawn", "يتثاءب", "Opens a wide yawn.", False),
    ("sneeze", 4, "Sneeze", "يعطس", "Jerks forward with a sneeze.", False),
    ("shake_off", 4, "Shake off", "ينفض نفسه", "Shakes from head to tail.", False),
    ("scratch_ear", 4, "Scratch ear", "يحك أذنه", "Scratches behind one ear.", False),
    ("loaf", 4, "Loaf", "جلسة الرغيف", "Tucks paws into a loaf.", False),
    ("curl_up", 4, "Curl up", "يتكور", "Curls into a ball.", False),
    ("peek_edge", 4, "Peek from edge", "يطل من الحافة", "Peeks in from the screen edge.", True),
    ("climb_edge", 6, "Climb edge", "يتسلق الحافة", "Climbs along the screen edge.", True),
    ("hang_top", 4, "Hang from top", "يتعلق من الأعلى", "Hangs from the top edge.", True),
    ("slide_fall", 6, "Slide and land", "ينزلق ويهبط", "Slides down and lands.", True),
    ("backflip", 6, "Backflip", "شقلبة خلفية", "Flips backward and lands.", True),
    ("yarn_play", 6, "Play with yarn", "يلعب بكرة صوف", "Bats a yarn ball.", False),
    ("butterfly_bat", 6, "Bat butterfly", "يضرب فراشة", "Bats at a butterfly.", True),
    ("mouse_chase", 6, "Chase mouse", "يطارد فأرا", "Chases a toy mouse.", True),
    ("laser_chase", 6, "Chase laser", "يطارد نقطة ليزر", "Chases a laser dot.", True),
    ("hiss", 4, "Hiss", "يفح", "Hisses with mouth open.", False),
    ("arch_back", 4, "Arch back", "يقوس ظهره", "Arches its back.", False),
    ("wiggle_jump", 4, "Wiggle before jump", "يهز قبل القفز", "Wiggles, then jumps.", True),
    ("head_tilt", 4, "Head tilt", "يميل رأسه", "Tilts its head.", False),
    ("slow_blink", 4, "Slow blink", "رمشة بطيئة", "Blinks slowly.", False),
    ("wave_paw", 4, "Wave paw", "يلوح بمخلبه", "Waves one paw.", False),
    ("sit_pretty", 4, "Sit pretty", "يجلس بأدب", "Sits up tall.", False),
    ("tiptoe", 6, "Tip-toe walk", "مشي على أطراف الأصابع", "Walks high on its toes.", True),
    ("spin", 6, "Spin", "يدور", "Spins in place.", False),
    ("dance", 6, "Dance", "يرقص", "Steps side to side.", False),
    ("hide_pop", 6, "Hide and pop", "يختبئ ثم يظهر", "Ducks down, then pops up.", False),
    ("sleep_side", 4, "Sleep on side", "ينام على جنبه", "Sleeps stretched on its side.", False),
    ("sleep_curl", 4, "Sleep curled", "ينام متكورا", "Sleeps curled up.", False),
    ("sleep_belly", 4, "Sleep belly up", "ينام على ظهره", "Sleeps belly-up.", False),
    ("crouch", 4, "Crouch", "ينخفض", "Crouches low.", False),
    ("leap", 4, "Leap", "يقفز بعيدا", "Leaps forward.", True),
    ("skid_stop", 4, "Skid stop", "يتوقف بانزلاق", "Skids to a stop.", True),
    ("look_around", 4, "Look around", "ينظر حوله", "Looks left and right.", False),
    ("sniff_ground", 4, "Sniff ground", "يشم الأرض", "Sniffs the ground.", False),
    ("paw_floor", 4, "Paw the floor", "يضرب الأرض", "Pats the floor.", False),
    ("chirp", 4, "Chirp", "يزقزق", "Chirps with a small hop.", False),
    ("chatter", 4, "Chatter", "يثرثر", "Chatters at something above.", False),
    ("groom_belly", 4, "Groom belly", "ينظف بطنه", "Licks its belly.", False),
    ("groom_tail", 4, "Groom tail", "ينظف ذيله", "Licks its tail.", False),
    ("balance", 4, "Balance", "يتوازن", "Balances on the back paws.", False),
    ("hop_back", 4, "Hop back", "يقفز للخلف", "Hops backward.", True),
    ("moonwalk", 6, "Moonwalk", "مشي خلفي", "Steps backward.", True),
    ("box_jump", 4, "Box jump", "قفزة صندوق", "Jumps straight up.", False),
    ("circle_walk", 6, "Walk in a circle", "يمشي في دائرة", "Walks a small circle.", True),
]

NEW_COUNTS = {name: count for name, count, *_ in NEW_ACTIONS}
MOVER_ACTIONS = {name for name, _c, _e, _a, _l, mover in NEW_ACTIONS if mover}


def _shift(grid, dx, dy, blank, put):
    src = [row[:] for row in grid]
    out = blank()
    for y, row in enumerate(src):
        for x, ch in enumerate(row):
            if ch != ".":
                put(out, x + dx, y + dy, ch)
    return out


def draw_action(base_grid, name, frame, blank, put, rect):
    """Return a 16x16 grid for one action frame."""
    g = [row[:] for row in base_grid]
    phase = frame % 4

    if name in ("roll_over", "roll_across", "somersault", "backflip", "spin", "tail_chase"):
        g = _shift(g, 0, 1 if phase in (1, 2) else 0, blank, put)
        put(g, 2 + phase, 3, "t")
        put(g, 13 - phase, 12, "d")
    if name in ("belly_up", "sleep_belly"):
        for y in range(6, 12):
            put(g, 7, y, "b")
            put(g, 8, y, "b")
        put(g, 5, 5, "w")
        put(g, 10, 5, "w")
    if name in ("zoomies", "tiptoe", "moonwalk", "mouse_chase", "laser_chase", "butterfly_bat"):
        put(g, 4, 14, "d")
        put(g, 11, 13 if phase % 2 else 14, "d")
    if name in ("pounce", "crouch", "wiggle_jump", "leap"):
        g = _shift(g, 1 if phase > 1 else 0, 2 if phase < 2 else -1, blank, put)
    if name in ("stretch_side",):
        rect(g, 1, 9, 14, 3, "f")
    if name in ("stretch_up", "sit_pretty", "balance", "hang_top"):
        put(g, 5, 1, "w")
        put(g, 10, 1, "w")
        put(g, 5, 0, "d")
        put(g, 10, 0, "d")
    if name == "knead":
        put(g, 5 if phase % 2 == 0 else 10, 13, "w")
        put(g, 6 if phase % 2 == 0 else 9, 14, "w")
    if name == "yawn":
        put(g, 7, 8, "n")
        put(g, 8, 8, "p")
        put(g, 7, 9, "p")
    if name == "sneeze":
        put(g, 12, 7, "e")
        put(g, 13, 6 + phase % 2, "e")
        g = _shift(g, 1 if phase == 2 else 0, 0, blank, put)
    if name == "shake_off":
        g = _shift(g, -1 if phase % 2 else 1, 0, blank, put)
    if name == "scratch_ear":
        put(g, 11, 2 + phase % 2, "w")
        put(g, 12, 3, "w")
    if name in ("loaf", "curl_up", "sleep_curl"):
        rect(g, 4, 10, 8, 4, "f")
        put(g, 6, 8, "o")
        put(g, 9, 8, "o")
    if name in ("peek_edge", "hide_pop"):
        cut = 10 if (name == "hide_pop" and phase < 2) else 12
        for y in range(cut, 16):
            for x in range(16):
                g[y][x] = "."
    if name == "climb_edge":
        g = _shift(g, 0, -phase, blank, put)
        put(g, 14, 4 + phase, "d")
    if name == "slide_fall":
        g = _shift(g, 0, phase - 1, blank, put)
    if name == "yarn_play":
        put(g, 13, 11 + phase % 2, "n")
        put(g, 14, 12, "n")
        put(g, 12, 12, "t")
    if name == "butterfly_bat":
        put(g, 13, 3 + phase % 3, "t")
        put(g, 14, 2 + phase % 3, "n")
        put(g, 12, 3 + phase % 3, "n")
    if name == "mouse_chase":
        put(g, 13, 12, "d")
        put(g, 14, 12, "o")
        put(g, 14, 11, "n")
    if name == "laser_chase":
        put(g, 2 + phase * 3, 13, "n")
    if name in ("hiss", "arch_back"):
        put(g, 7, 4, "o")
        put(g, 8, 3, "o")
        put(g, 8, 9, "n")
        if name == "hiss":
            put(g, 12, 7, "e")
    if name == "head_tilt":
        g = _shift(g, 1 if phase > 1 else 0, 0, blank, put)
        put(g, 11, 3, "f")
    if name == "slow_blink":
        if phase in (1, 2):
            put(g, 6, 6, "o")
            put(g, 9, 6, "o")
    if name == "wave_paw":
        put(g, 13, 6 - phase % 3, "w")
        put(g, 13, 7 - phase % 3, "w")
    if name == "dance":
        g = _shift(g, -1 if phase % 2 else 1, 0, blank, put)
        put(g, 3, 2, "t")
    if name == "sleep_side":
        rect(g, 2, 10, 12, 3, "f")
        put(g, 3, 9, "o")
        put(g, 4, 9, "o")
    if name == "skid_stop":
        put(g, 1, 14, "d")
        put(g, 2, 14, "d")
    if name == "look_around":
        look = -1 if phase < 2 else 1
        put(g, 6 + look, 6, "p")
        put(g, 9 + look, 6, "p")
    if name == "sniff_ground":
        g = _shift(g, 0, 2, blank, put)
        put(g, 8, 14, "n")
    if name == "paw_floor":
        put(g, 8, 14, "w")
        put(g, 9, 13 + phase % 2, "w")
    if name in ("chirp", "chatter"):
        put(g, 8, 8, "n")
        put(g, 13, 2, "e")
        if name == "chatter":
            put(g, 14, 1 + phase % 2, "e")
    if name == "groom_belly":
        put(g, 7, 10, "n")
        put(g, 8, 11, "n")
    if name == "groom_tail":
        put(g, 2, 9, "n")
        put(g, 1, 8 + phase % 2, "t")
    if name == "hop_back":
        g = _shift(g, -phase, -1 if phase in (1, 2) else 0, blank, put)
    if name == "box_jump":
        g = _shift(g, 0, -2 if phase in (1, 2) else 0, blank, put)
    if name == "circle_walk":
        g = _shift(g, (phase % 3) - 1, 1 if phase == 2 else 0, blank, put)
    return g
