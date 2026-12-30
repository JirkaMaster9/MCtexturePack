#!/usr/bin/env python3
"""Cuts docs/pics out of screenshots of the real game (1280x720).  photos.py FOLDER
gK-X.png: pack K has style K of every part that comes in styles; X is the place where it was taken."""
import re, sys
from pathlib import Path
from PIL import Image
D = Path(__file__).parent.parent / 'docs'
T = (D / 'parts.js').read_text()
SRC = Path(sys.argv[1])


def cut(name, shot, x, y, w, turn=0):
    im = Image.open(SRC / f'{shot}.png').convert('RGB').crop((x, y, x + w, y + round(w * 9 / 16)))
    if turn: im = Image.open(SRC / f'{shot}.png').convert('RGB').crop((x, y, x + w, y + w)).rotate(turn).crop((0, (w - im.height) // 2, w, (w + im.height) // 2))
    im.resize((640, 360), Image.NEAREST if w <= 320 else Image.LANCZOS).save(D / f'pics/{name}.webp', quality=84, method=6)


EACH = {'elytraskin': ('a', 490, 235, 560), 'crystalskin': ('a', 150, 270, 320), 'moonskin': ('h', 480, 90, 320, 90), 'endsky': ('j', 0, 0, 1280), 'deathfx': ('b', 420, 0, 860),
        'xpbar': ('l', 480, 562, 256), 'locator': ('g', 512, 566, 256), 'glow': ('a', 235, 265, 400), 'grid': ('a', 300, 400, 568)}
for part, at in EACH.items():
    styles = re.findall(r"(\w+): '", re.search(rf"id: '{part}'.*?select: \['style', '\w+', \{{(.*?)\}}", T)[1])
    for k, s in enumerate(styles):
        cut(f'{part}-{s}', f'g{k}-{at[0]}', *at[1:])
for part, at in {'swirls': ('g0-b', 130, 90, 480), 'scoreboard': ('g1-g', 960, 235, 320), 'redstone': ('g0-d', 270, 200, 880), 'climb': ('g0-d', 180, 30, 830), 'slotnumbers': ('g0-l', 360, 556, 256),
                 'living': ('g0-c', 300, 150, 800), 'endportal': ('g0-e', 320, 100, 640), 'panorama-warp': ('g0-k', 0, 0, 1280), 'panorama-forest': ('g1-k', 0, 0, 1280),
                 'esptame': ('h1-2', 540, 200, 500), 'espparticles': ('h1-1', 420, 200, 360), 'espmining': ('hm-4', 480, 326, 320),
                 'espplayers-hologram': ('h1-2', 300, 275, 320), 'espplayers-galaxy': ('h2-2', 300, 275, 320), 'espcrystals-galaxy': ('h1-2', 210, 270, 320), 'espcrystals-hologram': ('h2-2', 210, 270, 320)}.items():
    if (SRC / f'{at[0]}.png').exists(): cut(part, *at)
