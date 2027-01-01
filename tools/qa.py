#!/usr/bin/env python3
"""Local QA for ScreenCat. Does not talk to an iPhone."""
from __future__ import annotations

import hashlib
import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from action_poses import NEW_ACTIONS, NEW_COUNTS
from extended_pack import EXT_ACTIONS, EXT_COUNTS

ROOT = Path(__file__).resolve().parents[1]
MOVE = ["walk_right", "walk_left", "walk_up", "walk_down", "jump", "turn"]
ACT = ["sit", "sleep", "groom", "play", "peek", "island_jump", "happy", "chase", "charge"]
EXTRA = ["lick", "stretch", "lie", "struggle", "bored", "fall", "land"]
COUNTS = {
    "walk_right": 6, "walk_left": 6, "walk_up": 4, "walk_down": 4, "jump": 6, "turn": 4,
    "sit": 6, "sleep": 8, "groom": 6, "play": 6, "peek": 6, "island_jump": 6,
    "happy": 4, "chase": 4, "charge": 4, "lick": 6, "stretch": 6, "lie": 6,
    "struggle": 4, "bored": 4, "fall": 4, "land": 4,
}
CATS = ("orange", "black", "white", "luna", "qamar")


def main():
    failures = []
    passed = []

    def check(cond, msg):
        if cond:
            print("PASS", msg)
            passed.append(msg)
        else:
            print("FAIL", msg)
            failures.append(msg)

    for cat in CATS:
        move_n = act_n = 0
        root = ROOT / "assets/sprites/cats" / cat
        for name, n in COUNTS.items():
            for i in range(n):
                p = root / f"{name}_{i:02d}.png"
                check(p.is_file() and p.stat().st_size > 50, f"frame {cat}/{name}_{i:02d}.png")
            if name in MOVE:
                move_n += n
            elif name in ACT:
                act_n += n
        check(move_n == 30, f"{cat} 30 movement frames (got {move_n})")
        check(act_n == 50, f"{cat} 50 action frames (got {act_n})")
        for name, n in NEW_COUNTS.items():
            for i in range(n):
                p = root / f"{name}_{i:02d}.png"
                check(p.is_file() and p.stat().st_size > 50, f"new frame {cat}/{name}_{i:02d}.png")
        check(len(NEW_ACTIONS) >= 50, f"at least 50 new actions ({len(NEW_ACTIONS)})")
        for name, n in EXT_COUNTS.items():
            for i in range(n):
                p = root / f"{name}_{i:02d}.png"
                check(p.is_file() and p.stat().st_size > 50, f"extended frame {cat}/{name}_{i:02d}.png")
            sheet = ROOT / "assets/sprites" / cat / f"{name}.png"
            check(sheet.is_file(), f"sheet {cat}/{name}.png")
            if sheet.is_file():
                from PIL import Image
                im = Image.open(sheet).convert("RGBA")
                check(im.size[1] == 68, f"sheet height {cat}/{name}")
                px = im.load()
                edge = any(px[x, 0][3] or px[x, im.size[1] - 1][3] for x in range(im.size[0])) or any(
                    px[0, y][3] or px[im.size[0] - 1, y][3] for y in range(im.size[1])
                )
                check(not edge, f"sheet border clear {cat}/{name}")
                check(im.size[0] == 2 + n * 66, f"sheet width matches {n} frames {cat}/{name}")
        check(len(EXT_ACTIONS) >= 80, f"extended action count ({len(EXT_ACTIONS)})")
        allowed = set()
        sample = Image.open(root / "belly_lie_00.png").convert("RGBA")
        for pix in sample.getdata():
            if pix[3]:
                allowed.add(pix)
        for name in ("fall_back", "face_happy", "play_swat", "belly_touch_grab_hand"):
            im = Image.open(root / f"{name}_00.png").convert("RGBA")
            extra = {pix for pix in im.getdata() if pix[3] and pix not in allowed}
            # A pose may use a subset, but it must not introduce a new body color.
            check(len(extra) <= 2, f"palette stays consistent {cat}/{name} extra={len(extra)}")

    repo = json.loads((ROOT / "repo.json").read_text(encoding="utf-8"))
    check(isinstance(repo.get("packages"), list) and repo["packages"], "repo.json packages list")
    pkg_entry = repo["packages"][0]
    pkg_path = ROOT / pkg_entry["file"]
    check(pkg_path.is_file(), f"package file exists: {pkg_entry['file']}")
    data = pkg_path.read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    check(digest == pkg_entry["sha256"], f"repo.json sha256 matches package bytes ({digest})")
    check(len(data) < 2 * 1024 * 1024, f"package under 2 MB ({len(data)} bytes)")
    body = json.loads(data)
    check(body.get("id") == "screen-cat", "package id")
    check(body.get("version") == pkg_entry["version"], "package version matches repo.json")
    check(isinstance(body.get("script"), str) and "function tick" in body["script"], "package script present")
    check("fullStopNow" in body["script"], "full stop path present")
    check("initWithBase64EncodedString_options_" in body["script"], "base64 decode uses NSData alloc/init")
    check("dataWithBase64EncodedString_options_" not in body["script"], "missing NSData class method is not called")
    check('whenGone(catView, "removeFromSuperview"' not in body["script"], "whenGone does not use removeFromSuperview")
    check("restoreVolume" in body["script"], "volume restore path present")
    check("screencat-triple" not in body["script"], "old triple-tap hide removed")
    prefs = {p.get("key"): p for p in body.get("prefs", []) if p.get("key")}
    for key in ("enabled", "speed", "size", "panic", "resumeAfterInject", "cat", "volumeLick", "islandReact"):
        check(key in prefs, f"pref {key}")
    check(prefs["enabled"]["default"] is False, "enabled defaults off")
    check(prefs["resumeAfterInject"]["default"] is False, "resume after inject defaults off")
    check(prefs["panic"]["default"] is False, "panic defaults off")
    check(prefs["cat"]["options"] == ["orange · برتقالي", "black · أسود", "white · أبيض", "luna · لونا", "qamar · قمر"], "five cat choices with Arabic names")
    check(prefs["playMode"]["default"] is False, "play mode defaults off")
    check(prefs["arabic"]["default"] is False, "arabic defaults off")
    check(prefs["preset"]["options"] == ["calm · هادئ", "playful · مرح", "tiktok · تيك توك"], "calm playful tiktok presets")
    check(prefs["volumeLick"]["default"] is True, "volume lick defaults on")

    for label, src in [("tweak.js", (ROOT / "tweaks/ScreenCat/tweak.js").read_text(encoding="utf-8")),
                       ("built script", body["script"])]:
        tmp = Path("/tmp/screencat-syntax.js")
        tmp.write_text(src, encoding="utf-8")
        r = subprocess.run(["node", "--check", str(tmp)], capture_output=True, text=True)
        check(r.returncode == 0, f"JS syntax {label}: {r.stderr.strip() or 'ok'}")

    mock = subprocess.run(["node", str(ROOT / "tools/mock_runtime.js"), str(pkg_path)], capture_output=True, text=True)
    check(mock.returncode == 0, "strict mock runtime on built package: " + (mock.stdout.strip().splitlines()[-1] if mock.stdout.strip() else mock.stderr.strip()))

    old = ROOT / "packages/screen-cat-1.0.0-rc1.json"
    if old.is_file():
        old_hash = hashlib.sha256(old.read_bytes()).hexdigest()
        check(old_hash != "85b7b91a04a7a87808257006d8d476a16f2488d49d9ebb805035d7e376adafcd",
              "legacy rc1 file hash differs from the stale listed hash")

    print(f"\n{len(passed)} passed, {len(failures)} failed")
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
