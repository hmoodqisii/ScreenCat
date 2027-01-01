#!/usr/bin/env python3
"""Build the jinsb source that phones download.

Writes repo.json and packages/screen-cat-<version>.json using the same JSON
shape as jinsb tools/make_source.py (indent=1, UTF-8). The SHA-256 in repo.json
is computed from the exact package bytes that are written to disk.
"""
from __future__ import annotations

import base64
import hashlib
import json
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from action_poses import NEW_COUNTS
from extended_pack import EXT_COUNTS

ROOT = Path(__file__).resolve().parents[1]
TWEAK = ROOT / "tweaks" / "ScreenCat"
ASSETS = ROOT / "assets"
PACKAGES = ROOT / "packages"


def b64(path: Path) -> str:
    return base64.b64encode(path.read_bytes()).decode("ascii")


def load_group(folder: Path, names: list[str], counts: dict[str, int]) -> dict[str, list[str]]:
    out = {}
    for name in names:
        frames = []
        for i in range(counts[name]):
            path = folder / f"{name}_{i:02d}.png"
            if not path.is_file():
                raise SystemExit(f"missing frame {path}")
            frames.append(b64(path))
        out[name] = frames
    return out


MOVE = {
    "walk_right": 6, "walk_left": 6, "walk_up": 4, "walk_down": 4, "jump": 6, "turn": 4
}
ACT = {
    "sit": 6, "sleep": 8, "groom": 6, "play": 6, "peek": 6,
    "island_jump": 6, "happy": 4, "chase": 4, "charge": 4
}
EXTRA = {"lick": 6, "stretch": 6, "lie": 6, "struggle": 4, "bored": 4, "fall": 4, "land": 4}
# Sheets keep 4 frames. The jinsb package embeds 3 extended frames per action so the
# JSON stays under the 2 MB package limit. Runtime reads the embedded frame count.
EXT_EMBED = {name: min(3, count) for name, count in EXT_COUNTS.items()}
ANIMS = {**MOVE, **ACT, **EXTRA, **NEW_COUNTS, **EXT_EMBED}
CAT_IDS = ("orange", "black", "white", "luna", "qamar")


def embed_script() -> str:
    script = (TWEAK / "tweak.js").read_text(encoding="utf-8")
    sprites = {}
    for cat in CAT_IDS:
        sprites[cat] = load_group(ASSETS / "sprites" / "cats" / cat, list(ANIMS), ANIMS)
    accessories = {name: b64(ASSETS / "accessories" / f"{name}.png") for name in ("beanie", "party", "santa")}
    particles = {name: b64(ASSETS / "particles" / f"{name}.png") for name in ("heart", "zzz", "spark", "shadow")}
    script = script.replace("const SPRITES = {};", "const SPRITES = " + json.dumps(sprites, separators=(",", ":")) + ";")
    script = script.replace("const ACCESSORIES = {};", "const ACCESSORIES = " + json.dumps(accessories, separators=(",", ":")) + ";")
    script = script.replace("const PARTICLES = {};", "const PARTICLES = " + json.dumps(particles, separators=(",", ":")) + ";")
    if "const SPRITES = {};" in script:
        raise SystemExit("failed to embed sprites")
    return script


def dump_bytes(obj) -> bytes:
    # Match jinsb make_source.py: indent=1, ensure_ascii=False, no extra trailing spaces.
    # Write those exact bytes; hash those exact bytes. A trailing newline is NOT added.
    return json.dumps(obj, ensure_ascii=False, indent=1).encode("utf-8")


def main():
    package_meta = json.loads((TWEAK / "package.json").read_text(encoding="utf-8"))
    source = json.loads((ROOT / "source.json").read_text(encoding="utf-8"))
    script = embed_script()
    body = {
        "id": package_meta["id"],
        "name": package_meta["name"],
        "version": package_meta["version"],
        "author": package_meta["author"],
        "description": package_meta["description"],
        "section": package_meta["section"],
        "prefs": package_meta["prefs"],
        "script": script,
    }
    data = dump_bytes(body)
    PACKAGES.mkdir(exist_ok=True)
    rel = f"packages/{package_meta['id']}-{package_meta['version']}.json"
    (ROOT / rel).write_bytes(data)
    digest = hashlib.sha256(data).hexdigest()

    icon_src = ASSETS / "icon.png"
    if icon_src.is_file():
        shutil.copyfile(icon_src, ROOT / "icon.png")
        icons = ROOT / "icons"
        icons.mkdir(exist_ok=True)
        shutil.copyfile(icon_src, icons / f"{package_meta['id']}.png")

    repo = {
        "name": source["name"],
        "description": source.get("description", ""),
        "icon": "icon.png",
        "packages": [
            {
                "id": package_meta["id"],
                "name": package_meta["name"],
                "version": package_meta["version"],
                "author": package_meta["author"],
                "description": package_meta["description"],
                "section": package_meta["section"],
                "file": rel,
                "sha256": digest,
                "icon": f"icons/{package_meta['id']}.png",
            }
        ],
    }
    repo_bytes = dump_bytes(repo) + b"\n"
    (ROOT / "repo.json").write_bytes(repo_bytes)

    dist = ROOT / "dist"
    dist.mkdir(exist_ok=True)
    shutil.copyfile(ROOT / rel, dist / Path(rel).name)
    (dist / "SHA256SUMS").write_text(f"{digest}  {Path(rel).name}\n", encoding="utf-8")
    print(f"built {rel}")
    print(f"sha256 {digest}")
    print(f"bytes {len(data)}")


if __name__ == "__main__":
    main()
