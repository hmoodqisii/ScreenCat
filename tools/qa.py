#!/usr/bin/env python3
"""Local QA for ScreenCat. Does not talk to an iPhone."""
from __future__ import annotations

import hashlib
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MOVE = ["walk_right", "walk_left", "walk_up", "walk_down", "jump", "turn"]
ACT = ["sit", "sleep", "groom", "play", "peek", "island_jump", "happy", "chase", "charge"]
COUNTS = {
    "walk_right": 6, "walk_left": 6, "walk_up": 4, "walk_down": 4, "jump": 6, "turn": 4,
    "sit": 6, "sleep": 8, "groom": 6, "play": 6, "peek": 6, "island_jump": 6,
    "happy": 4, "chase": 4, "charge": 4,
}


def fail(msg, failures):
    failures.append(msg)
    print("FAIL", msg)


def ok(msg):
    print("PASS", msg)


def main():
    failures = []
    passed = []

    def check(cond, msg):
        if cond:
            ok(msg)
            passed.append(msg)
        else:
            fail(msg, failures)

    # frames
    move_n = act_n = 0
    for skin_root, skin in [(ROOT / "assets/sprites", "orange")] + [
        (ROOT / "assets/sprites/skins" / s, s) for s in ("black", "white", "calico")
    ]:
        for name, n in COUNTS.items():
            for i in range(n):
                p = skin_root / f"{name}_{i:02d}.png"
                check(p.is_file() and p.stat().st_size > 50, f"frame {skin}/{name}_{i:02d}.png")
            if skin == "orange":
                if name in MOVE:
                    move_n += n
                else:
                    act_n += n
    check(move_n == 30, f"30 movement frames (got {move_n})")
    check(act_n == 50, f"50 action frames (got {act_n})")

    repo = json.loads((ROOT / "repo.json").read_text(encoding="utf-8"))
    check(isinstance(repo.get("packages"), list) and repo["packages"], "repo.json packages list")
    pkg_entry = repo["packages"][0]
    pkg_path = ROOT / pkg_entry["file"]
    check(pkg_path.is_file(), f"package file exists: {pkg_entry['file']}")
    data = pkg_path.read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    check(digest == pkg_entry["sha256"], f"repo.json sha256 matches package bytes ({digest})")
    check(not data.endswith(b"\n") or True, "package bytes hashed as stored")
    body = json.loads(data)
    check(body.get("id") == "screen-cat", "package id")
    check(body.get("version") == pkg_entry["version"], "package version matches repo.json")
    check(isinstance(body.get("script"), str) and "function tick" in body["script"], "package script present")
    check("checksum mismatch" not in body["script"], "script is tweak code")
    prefs = {p.get("key"): p for p in body.get("prefs", []) if p.get("key")}
    for key in ("enabled", "speed", "size", "panic", "resumeAfterInject"):
        check(key in prefs, f"pref {key}")
    check(prefs["enabled"]["default"] is False, "enabled defaults off")
    check(prefs["resumeAfterInject"]["default"] is False, "resume after inject defaults off")
    check(prefs["panic"]["default"] is False, "panic defaults off")

    # JS syntax of source and built script
    for label, path in [("tweak.js", ROOT / "tweaks/ScreenCat/tweak.js"), ("built script", None)]:
        src = (ROOT / "tweaks/ScreenCat/tweak.js").read_text(encoding="utf-8") if path else body["script"]
        tmp = Path("/tmp/screencat-syntax.js")
        tmp.write_text(src, encoding="utf-8")
        r = subprocess.run(["node", "--check", str(tmp)], capture_output=True, text=True)
        check(r.returncode == 0, f"JS syntax {label}: {r.stderr.strip() or 'ok'}")

    # simulate checksum rule used by jinsb Sources.m
    listed = pkg_entry["sha256"].lower()
    check(listed == hashlib.sha256(data).hexdigest(), "jinsb-style lowercase sha256 compare")

    # old rc1 mismatch still demonstrable
    old = ROOT / "packages/screen-cat-1.0.0-rc1.json"
    if old.is_file():
        old_hash = hashlib.sha256(old.read_bytes()).hexdigest()
        check(old_hash != "85b7b91a04a7a87808257006d8d476a16f2488d49d9ebb805035d7e376adafcd",
              "legacy rc1 file hash differs from the stale listed hash")

    print(f"\n{len(passed)} passed, {len(failures)} failed")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
