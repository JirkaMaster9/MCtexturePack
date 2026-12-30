"""Third round of parts: more styles to choose from. Used by build_parts.py; everything here is drawn or computed for this site."""
import base64, io, json, math, random, struct, subprocess, tempfile
from pathlib import Path
from PIL import Image, ImageDraw
from decor import cyan

A = 'assets/minecraft/'
T = 'textures/'
EDGE = (64, 220, 255)


def noise(x, y, seed=0):
    h = lambda i, j: random.Random(i * 7919 + j * 104729 + seed * 31).random()
    i, j = math.floor(x), math.floor(y)
    s = lambda v: v * v * (3 - 2 * v)
    u, v = s(x - i), s(y - j)
    return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v


def fbm(x, y, seed=0): return .55 * noise(x, y, seed) + .3 * noise(x * 2.1, y * 2.1, seed + 1) + .15 * noise(x * 4.3, y * 4.3, seed + 2)
def mix(a, b, t): return tuple(int(p + (q - p) * max(0, min(1, t))) for p, q in zip(a, b))
def draw(w, h, f):
    im = Image.new('RGBA', (w, h))
    im.putdata([f(x, y) or (0, 0, 0, 0) for y in range(h) for x in range(w)])
    return im


def tone(v):
    """Any picture in shades of the edge cyan, with its contrast stretched, for the site to recolor."""
    lum = [(r * 3 + g * 6 + b) / 10 for r, g, b, a in v.getdata() if a]
    lo, hi = min(lum), max(lum)
    def f(r, g, b, a):
        k = ((r * 3 + g * 6 + b) / 10 - lo) / max(1, hi - lo)
        m, s = .38 + .62 * min(1, k * 1.5), .75 - .5 * max(0, k - .6) / .4
        return (int(255 * m * (1 - s)), int(255 * m * (1 - s * .18)), int(255 * m), a)
    v.putdata([f(*p) for p in v.getdata()])
    return v


def build(parts, put, raw, van, png, patch, JAR, VAN):
    J = lambda o: json.dumps(o).encode()
    got = lambda part, p: Image.open(io.BytesIO(base64.b64decode(parts[part][p][4:]))).convert('RGBA')

    # ---- hotbars, drawn at double size ------------------------------------------------
    def galaxy(x, y, s=1):
        n, m = fbm(x / 18, y / 18, 3), fbm(x / 26, y / 26, 9)
        star = random.Random(x * 991 + y * 77).random() > .985
        return (255, 255, 255) if star else (int(14 + 150 * n * n * s), int(8 + 60 * m * m), int(34 + 190 * n * m + 60 * m))

    def lava(x, y):
        v = 1 - abs(2 * fbm(x / 12, y / 12, 5) - 1)
        return mix(mix((40, 8, 6), (255, 72, 5), (v - .55) / .3), (255, 235, 90), (v - .86) / .12)

    def bar(style):
        def cell(x, y, w, h, side=False):
            """x, y inside a piece of the bar; slots are 40 pixels wide"""
            e = min(x, y, w - 1 - x, h - 1 - y)
            sx = (x - 2) % 40 if not side else x - (w - 40) // 2
            se = min(sx, 39 - sx, y - 2, h - 3 - y)
            if style == 'clean':
                return None
            if style == 'neon':
                return (*EDGE, 255) if e < 2 else (*mix((0, 0, 0), EDGE, .35), 170) if se < 1 else (6, 10, 16, 175)
            if style == 'round':
                X, Y = abs(sx - 19.5), abs(y - (h - 1) / 2)
                q = math.hypot(max(0, X - 9), max(0, Y - 9))
                return None if q > 9.5 else (215, 235, 245, 150) if q > 8 else (8, 12, 18, 135)
            if style == 'galaxy':
                return (170, 110, 255, 255) if e < 2 else (150, 120, 220, 150) if se < 1 else (*galaxy(x, y), 215)
            if style == 'lava':
                return (30, 8, 8, 255) if e < 2 or se < 2 else (*mix((0, 0, 0), lava(x, y), .8), 235)
            if style == 'gold':
                k = .75 + .25 * math.sin(x * .12 + y * .3)
                return (int(255 * k), int(196 * k), int(64 * k), 255) if e < 2 or (e < 4 and se < 1) else (150, 105, 30, 255) if se < 1 else (18, 14, 12, 225)
            if style == 'ice':
                v = 1 - abs(2 * fbm(x / 14, y / 14, 8) - 1)
                return (235, 250, 255, 235) if e < 2 or v > .97 else (210, 238, 255, 190) if se < 1 else (130, 195, 235, 95 + int(50 * fbm(x / 9, y / 9)))
            if style == 'carbon':
                k = 34 if ((x // 4) + (y // 4)) % 2 else 20
                k += 8 * ((x + y) % 4 < 2)
                return (72, 76, 84, 255) if e < 2 else (8, 8, 10, 255) if se < 2 else (k, k, k + 3, 240)
            if style == 'sakura':
                n = random.Random((x // 4) * 31 + (y // 4) * 997).random()
                return (255, 176, 205, 255) if e < 2 else (255, 205, 224, 170) if se < 1 else (255, 150, 190, 235) if n > .93 else (74, 26, 50, 185)
        return cell

    def pick(style):
        def f(x, y):
            e = min(x, y, 47 - x, 45 - y)
            if style in ('clean', 'neon', 'carbon'):
                corner = min(x, 47 - x) < 14 and min(y, 45 - y) < 14
                if e < 3 and (corner or style != 'clean'):
                    return (255, 255, 255, 255) if e == 1 and style != 'carbon' else (*EDGE, 255)
                return (*EDGE, 40) if style == 'neon' else None
            if style == 'round':
                q = math.hypot(max(0, abs(x - 23.5) - 11), max(0, abs(y - 22.5) - 11))
                return (*EDGE, 255) if 8.5 < q <= 11.5 else (*EDGE, 45) if q <= 8.5 else None
            c = {'galaxy': ((255, 255, 255), (190, 90, 255)), 'lava': ((255, 235, 120), (255, 90, 10)), 'gold': ((255, 250, 200), (255, 190, 40)), 'ice': ((255, 255, 255), (120, 215, 255)), 'sakura': ((255, 255, 255), (255, 120, 170))}[style]
            return (*c[0], 255) if e in (2, 3) else (*c[1], 255) if e < 6 else None
        return f
    H = T + 'gui/sprites/hud/'
    for s in ('clean', 'neon', 'round', 'galaxy', 'lava', 'gold', 'ice', 'carbon', 'sakura'):
        c = bar(s)
        raw('hotbar', f'@{s}/{H}hotbar.png', png(draw(364, 44, lambda x, y: c(x, y, 364, 44))))
        off = draw(44, 44, lambda x, y: c(x, y, 44, 44, True))
        for side, at in (('left', 0), ('right', 14)):
            o = Image.new('RGBA', (58, 48)); o.paste(off, (at, 2))
            raw('hotbar', f'@{s}/{H}hotbar_offhand_{side}.png', png(o))
        raw('hotbar', f'@{s}/{H}hotbar_selection.png', png(draw(48, 46, pick(s))))

    # ---- buttons ----------------------------------------------------------------------
    def button(style, hot, off):
        def f(x, y):
            e = min(x, y, 199 - x, 19 - y)
            up = 1 - y / 19
            if style == 'neon':
                return (*(EDGE if hot else (60, 72, 84) if off else mix((0, 0, 0), EDGE, .55)), 255) if e < 1 else (*mix((8, 12, 20), EDGE, .28 if hot else 0), 215)
            if style == 'round':
                if (x if x < 100 else 199 - x) + min(y, 19 - y) < 2: return None
                k = 1.25 if hot else .55 if off else 1
                return (*(min(255, int(v * k)) for v in mix((38, 92, 118), (70, 160, 195), up)), 255) if e > 0 else (12, 32, 42, 255)
            if style == 'gold':
                return ((255, 240, 170) if hot else (110, 84, 40) if off else (222, 165, 52)) + (255,) if e < 1 else mix((22, 16, 10), (64, 46, 18), up + (.5 if hot else 0)) + (240,)
            if style == 'stone':
                n = random.Random((x % 16) * 41 + y * 7).random() * 16
                k = 1.3 if hot else .55 if off else 1
                b = 128 if e > 1 else 172 if (y < 2 or x < 2) else 74
                return tuple(min(255, int((b + n - 8) * k)) for _ in range(3)) + (255,) if e > 0 else (20, 20, 20, 255)
            if style == 'candy':
                k = 1.12 if hot else .6 if off else 1
                return (*(min(255, int(v * k)) for v in ((255, 255, 255) if y == 3 and 3 < x < 196 else mix((214, 70, 140), (255, 158, 205), up))), 255) if e > 0 else (120, 26, 76, 255)
        return f
    W = T + 'gui/sprites/widget/'
    for s in ('neon', 'round', 'gold', 'stone', 'candy'):
        for n, hot, off in (('button', 0, 0), ('button_highlighted', 1, 0), ('button_disabled', 0, 1)):
            raw('widgets', f'@{s}/{W}{n}.png', png(draw(200, 20, button(s, hot, off))))
            raw('widgets', f'@{s}/{W}{n}.png.mcmeta', JAR.read(f'{A}{W}{n}.png.mcmeta'))

    # ---- heart shapes -----------------------------------------------------------------
    SHAPES = {'gem': ('..###..', '.#####.', '#######', '#######', '.#####.', '..###..', '...#...'), 'star': ('...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'),
              'skull': ('.#####.', '#######', '#..#..#', '#..#..#', '###.###', '.#####.', '.#.#.#.'), 'block': ('.......', '.#####.', '.#####.', '.#####.', '.#####.', '.#####.', '.......'),
              'drop': ('...#...', '...#...', '..###..', '.#####.', '#######', '#######', '.#####.')}
    for s, rows in SHAPES.items():
        cells = {(x + 1, y + 1) for y, r in enumerate(rows) for x, c in enumerate(r) if c == '#'}
        ring = {(x + a, y + b) for x, y in cells for a in (-1, 0, 1) for b in (-1, 0, 1) if not (a and b)} - cells
        for p in sorted(VAN):
            if not p.startswith(H + 'heart/') or not p.endswith('.png'): continue
            n = p.split('/')[-1][:-4]
            if 'vehicle' in n: continue
            v = van(p); im = Image.new('RGBA', (9, 9))
            if n.startswith('container'):
                for q in cells: im.putpixel(q, (40, 20, 24, 255))
                for q in ring: im.putpixel(q, (255, 255, 255, 255) if 'blinking' in n else (0, 0, 0, 255))
            else:
                if n.startswith(('full', 'half', 'hardcore_')): v = cyan(v)
                cols = sorted((c for c in v.getdata() if c[3] > 200), key=lambda c: sum(c[:3]))
                main = max(set(cols), key=cols.count)
                for x, y in cells:
                    if 'half' in n and x > 4: continue
                    im.putpixel((x, y), (*(mix(main[:3], (255, 255, 255), .65) if (x, y - 1) not in cells and x < 5 else mix(main[:3], (0, 0, 0), .3) if (x, y + 1) not in cells else main[:3]), 255))
            raw('hearts', f'@{s}/{p}', png(im))

    # ---- more hit shapes --------------------------------------------------------------
    HITS = {'sword': (('.......##', '......###', '.....###.', '....###..', '.#.###...', '..###....', '..##.....', '.#..#....', '#........'), (150, 235, 255)),
            'drop': (('....#....', '....#....', '...###...', '..#####..', '.#######.', '.#######.', '.#######.', '..#####..', '.........'), (225, 20, 30)),
            'crown': (('.........', '#...#...#', '#...#...#', '##.###.##', '#########', '#########', '.#######.', '.#######.', '.........'), (255, 205, 50)),
            'note': (('...######', '...######', '...#....#', '...#....#', '...#....#', '.###..###', '####.####', '.##...##.', '.........'), (190, 120, 255))}
    for k, (rows, col) in HITS.items():
        for name, c in (('critical_hit', col), ('enchanted_hit', (255, 255, 255))):
            im = Image.new('RGBA', (16, 16)); pts = {(x + 3, y + 3) for y, r in enumerate(rows) for x, q in enumerate(r) if q == '#'}
            for x, y in pts:
                for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)): im.putpixel((x + a, y + b), (20, 12, 24, 255))
            for x, y in pts: im.putpixel((x, y), (*mix(c, (255, 255, 255), .3 if y < 6 else 0), 255))
            raw('critstyle', f'@{k}/{T}particle/{name}.png', png(im))

    # ---- weapon skins: 48x48 sprites along the diagonal; alpha 251 lets "Galaxy weapons" fill the blade ------
    N = 48
    def along(f):
        def g(x, y):
            u, v = (x + (N - 1 - y)) / (2 * N - 2), (x - (N - 1 - y)) / math.sqrt(2)  # u: 0 handle to 1 tip, v: pixels to the side
            return f(u, v, x, y)
        return draw(N, N, g)
    steel = lambda k: mix((95, 105, 122), (244, 248, 255), k)
    def katana(u, v, x, y):
        w = v + 3.2 * math.sin(math.pi * max(0, (u - .28)) / .72 * .9)
        if u >= .30 and abs(w) < 1.9 * min(1, (1.0 - u) * 9) + .15: return (*(EDGE if w > .75 else steel(.55 + .4 * (w < -.6))), 251)
        if .265 <= u < .30 and abs(v) < 4.2: return (228, 178, 60, 255) if abs(v) < 3 else (120, 84, 22, 255)
        if .02 < u < .265 and abs(v) < 1.7: return (*(EDGE if (int(u * 60) + (v > 0)) % 3 == 0 else (24, 24, 32)), 255)
    def saber(u, v, x, y):
        q = max(0, u - .97) * 60
        if u >= .30 and math.hypot(v, q) < 2.9: return (255, 255, 255, 255) if math.hypot(v, q) < 1.1 else (*mix((255, 255, 255), EDGE, .55 if math.hypot(v, q) < 1.9 else 1), 251)
        if .04 < u < .30 and abs(v) < 2.0: return (*((30, 32, 38) if int(u * 45) % 3 == 0 else steel(.75 - .25 * abs(v))), 255) if not (.2 < u < .235 and v > 0) else (255, 60, 50, 255)
    def great(u, v, x, y):
        w = (4.6 + 1.1 * ((int(u * 26) % 3) - 1)) * min(1, (1.02 - u) * 6)
        if u >= .30 and abs(v) < w: return (*(EDGE if abs(v) < .8 and int(u * 40) % 5 < 3 else (EDGE if abs(v) > w - 1.1 else mix((22, 16, 34), (64, 44, 96), noise(x / 3, y / 3)))), 251)
        if .25 <= u < .30 and abs(v) < 7: return (58, 40, 84, 255) if abs(v) < 6 else (*EDGE, 255)
        if .03 < u < .25 and abs(v) < 1.6: return ((40, 30, 52) if int(u * 50) % 2 else (24, 18, 34)) + (255,)
    def scythe(u, v, x, y):
        a, b = math.hypot(x - 17, y - 27), math.hypot(x - 14, y - 31.5)
        if a < 25.5 and b > 25 and y < 24 and x > 3: return (*(EDGE if b < 26.4 else steel(.2 + .5 * (a < 23))), 251)
        if u < .93 and abs(v) < 1.3 and u > .02: return ((74, 48, 34) if v < 0 else (48, 30, 22)) + (255,) if not (.36 < u < .43) else (*EDGE, 255)
    def crystal(u, v, x, y):
        w = 3.4 * min(1, (1.0 - u) * 5) * (1 if u > .42 else (u - .26) * 6 + .2)
        if u >= .30 and abs(v) < w: return (*(mix(EDGE, (255, 255, 255), .75) if v < -w * .35 else EDGE if v < w * .3 else mix(EDGE, (20, 30, 90), .45)), 251)
        if .24 <= u < .30 and abs(v) < 5 - abs(u - .27) * 40: return (208, 214, 232, 255)
        if .03 < u < .24 and abs(v) < 1.4: return ((90, 98, 130) if int(u * 55) % 3 else (52, 56, 84)) + (255,)
    for k, f in dict(katana=katana, saber=saber, great=great, scythe=scythe, crystal=crystal).items():
        s = png(along(f))
        for m in ('netherite', 'diamond'): raw('swordskin', f'@{k}/{T}item/{m}_sword.png', s)

    # ---- totem and pearl skins ----------------------------------------------------------
    def ascii(rows, pal, k=2):
        im = Image.new('RGBA', (16, 16))
        for y, r in enumerate(rows):
            for x, c in enumerate(r):
                if c in pal: im.putpixel((x, y), (*pal[c], 255))
        return im.resize((16 * k, 16 * k), 0)
    TOTEM = {
        'skull': (('................', '....kkkkkkkk....', '...kwwwwwwwsk...', '..kwwwwwwwwssk..', '..kwwwwwwwwssk..', '..kwrrwwwrrssk..', '..kwrrwwwrrssk..', '..kwwwwkwwwssk..', '...kwwkkkwssk...', '....kwwwwssk....', '....kwkwkwsk....', '....kwkwkwsk....', '.....kkkkkk.....', '................', '................', '................'), dict(k=(24, 20, 30), w=(240, 238, 228), s=(186, 180, 172), r=(255, 46, 46))),
        'ghost': (('................', '.....kkkkkk.....', '....kwwwwwwk....', '...kwwwwwwwsk...', '...kwbbwwbbsk...', '...kwbbwwbbsk...', '...kwwwwwwwsk...', '...kpwwbbwpsk...', '...kwwwbbwwsk...', '..kwwwwwwwwssk..', '.kwwwwwwwwwwssk.', '..kkwwwwwwwskk..', '...kwwwwwwwsk...', '...kwwkkwwksk...', '....kk..kk.k....', '................'), dict(k=(70, 80, 130), w=(246, 250, 255), s=(196, 210, 240), b=(30, 30, 52), p=(255, 170, 190))),
        'duck': (('................', '......kkkk......', '.....kyyyyk.....', '....kyyyyyyk....', '....kybyybyk....', '....kyooooyk....', '....kyooooyk....', '.....kyyyyk.....', '..kkkyyyyyykkk..', '.kyykyyyyyykyyk.', '.kyyykyyyykyyyk.', '..kyykyyyykyyk..', '...kkyyyyyykk...', '.....koookk.....', '....koo.kook....', '................'), dict(k=(110, 74, 10), y=(255, 220, 60), o=(255, 140, 30), b=(20, 20, 24))),
        'heart': (('................', '................', '..kkkk...kkkk...', '.krrrrk.krrrrk..', 'krwwrrrkrrrrrdk.', 'krwrrrrrrrrrrdk.', 'krrrrrrrrrrrrdk.', 'krrrrrrrrrrrrdk.', '.krrrrrrrrrrdk..', '..krrrrrrrrdk...', '...krrrrrrdk....', '....krrrrdk.....', '.....krrdk......', '......kdk.......', '.......k........', '................'), dict(k=(70, 4, 24), r=(255, 60, 90), d=(196, 24, 62), w=(255, 225, 232))),
        'crown': (('................', '................', '.g.....g.....g..', '.y.....y.....y..', '.yy...yyy...yy..', '.yyy..yyy..yyd..', '.yyyyyyyyyyyyd..', '.yryyybbbyyyrd..', '.yryyybbbyyyrd..', '.yyyyyyyyyyyyd..', '.dddddddddddddd.'[:16], '.yyyyyyyyyyyyd..', '.dddddddddddd...', '................', '................', '................'), dict(g=(255, 255, 230), y=(255, 206, 54), d=(196, 134, 22), r=(230, 30, 60), b=(60, 150, 255))),
    }
    for k, (rows, pal) in TOTEM.items(): raw('totemskin', f'@{k}/{T}item/totem_of_undying.png', png(ascii(rows, pal)))
    def ball(f):
        def g(x, y):
            X, Y = (x - 15.5) / 13, (y - 15.5) / 13; r = math.hypot(X, Y)
            if r > 1: return None
            z = math.sqrt(1 - r * r); k = .45 + .65 * max(0, (-X * .5 - Y * .6 + z * .65))
            c = f(X, Y, z)
            return (*(min(255, int(v * k + (150 if (X + .38) ** 2 + (Y + .45) ** 2 < .02 else 0))) for v in c), 255)
        return png(draw(32, 32, g))
    raw('pearlskin', f'@eight/{T}item/ender_pearl.png', ball(lambda X, Y, z: ((20, 20, 24) if (abs(math.hypot(X, Y + .17) - .13) < .06 or abs(math.hypot(X, Y - .13) - .15) < .06) else (250, 250, 250)) if math.hypot(X, Y) < .46 else (52, 52, 62)))
    raw('pearlskin', f'@eye/{T}item/ender_pearl.png', ball(lambda X, Y, z: (12, 10, 16) if math.hypot(X, Y) < .2 else mix((40, 150, 255), (20, 60, 170), math.hypot(X, Y) * 2) if math.hypot(X, Y) < .46 else (225, 60, 60) if noise(X * 6 + 9, Y * 6, 4) > .78 else (250, 246, 240)))
    raw('pearlskin', f'@earth/{T}item/ender_pearl.png', ball(lambda X, Y, z: (250, 252, 255) if abs(Y) > .82 or noise(X * 5, Y * 8, 12) > .8 else (70, 180, 70) if fbm(X * 2.4 + 4, Y * 2.4 + 7, 6) > .52 else (40, 110, 230)))
    raw('pearlskin', f'@tennis/{T}item/ender_pearl.png', ball(lambda X, Y, z: (250, 252, 250) if abs(math.hypot(X - 1.15, Y) - .85) < .07 or abs(math.hypot(X + 1.15, Y) - .85) < .07 else (205, 240, 50)))
    raw('pearlskin', f'@magma/{T}item/ender_pearl.png', ball(lambda X, Y, z: tuple(min(255, int(c * 1.3)) for c in lava(X * 24 + 60, Y * 24 + 60))))
    def donut(x, y):
        X, Y = x - 15.5, y - 15.5; r, a = math.hypot(X, Y), math.atan2(Y, X)
        if not 4.5 < r < 14: return None
        icing = 5.6 < r < 12 + 1.0 * math.sin(a * 6)
        if icing and random.Random(int(x / 2) * 7 + int(y / 2) * 131).random() > .84: return random.Random(x // 2 + y // 2 * 50).choice(((255, 240, 90), (90, 220, 255), (255, 255, 255), (130, 255, 140))) + (255,)
        return (*mix((255, 120, 180), (255, 170, 210), .5 - Y / 26), 255) if icing else (*mix((226, 164, 90), (170, 106, 48), .5 + Y / 26), 255)
    raw('pearlskin', f'@donut/{T}item/ender_pearl.png', png(draw(32, 32, donut)))

    # ---- armor and chests with glowing edges, at double size ----------------------------
    def tron(v, boxes, dark, line=EDGE):
        v = v.resize((v.width * 2, v.height * 2), 0)
        o = Image.new('RGBA', v.size)
        for (U, V), (w, h, d) in boxes:
            for x0, y0, x1, y1 in ((U + d, V, U + d + w, V + d), (U + d + w, V, U + d + 2 * w, V + d), (U, V + d, U + d, V + d + h), (U + d, V + d, U + d + w, V + d + h), (U + d + w, V + d, U + 2 * d + w, V + d + h), (U + 2 * d + w, V + d, U + 2 * d + 2 * w, V + d + h)):
                box = range(x0 * 2, min(x1 * 2, v.width)), range(y0 * 2, min(y1 * 2, v.height))
                solid = lambda x, y: x in box[0] and y in box[1] and v.getpixel((x, y))[3] > 128
                for y in box[1]:
                    for x in box[0]:
                        if solid(x, y):
                            rim = not all(solid(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                            k = sum(v.getpixel((x, y))[:3]) / 765
                            o.putpixel((x, y), (*(line if rim else tuple(int(c * (.6 + k)) for c in dark)), 255))
        return o
    def marks(im):  # so the effect and through-walls shaders still know that this is armor
        im.putpixel((0, 0), (17, 99, 203, 2)); im.putpixel((1, 0), (17, 99, 210, 2)); return im
    E = T + 'entity/equipment/'
    arm = [((0, 0), (8, 8, 8)), ((32, 0), (8, 8, 8)), ((0, 16), (4, 12, 4)), ((16, 16), (8, 12, 4)), ((40, 16), (4, 12, 4))]
    for k in ('humanoid', 'humanoid_leggings'):
        put('neonarmor', f'{E}{k}/netherite.png', png(marks(tron(van(f'{E}{k}/netherite.png'), arm, (22, 24, 32)))))
        parts['blacknetherite'][f'{E}{k}/netherite.png'] = 'b64:' + base64.b64encode(png(marks(got('blacknetherite', f'{E}{k}/netherite.png')))).decode()
    e = van(E + 'wings/elytra.png')
    e.putdata([(int(40 * k), int(200 * k), int(255 * k), a) for r, g, b, a in e.getdata() for k in [min(1, .35 + (r + g + b) / 520)]])
    put('elytrabright', E + 'wings/elytra.png', png(marks(e)))
    for n in ('normal', 'normal_left', 'normal_right', 'ender'):
        w = 14 if n in ('normal', 'ender') else 15
        put('neonchest', f'{T}entity/chest/{n}.png', png(tron(van(f'{T}entity/chest/{n}.png'), [((0, 0), (w, 5, 14)), ((0, 19), (w, 10, 14)), ((0, 0), (2 if w == 14 else 1, 4, 1))], (20, 24, 34) if n != 'ender' else (30, 12, 44), EDGE if n != 'ender' else (225, 70, 255))))

    # ---- lava and portals in any color -------------------------------------------------
    for n in ('lava_still', 'lava_flow'):
        p = f'{T}block/{n}.png'
        raw('lavacolor', f'@plain/{p}', png(tone(van(p)))); raw('lavacolor', f'@plain/{p}.mcmeta', JAR.read(A + p + '.mcmeta'))
        if p in parts['clearlava']: raw('lavacolor', f'@clear/{p}', png(tone(got('clearlava', p))))
    p = T + 'block/nether_portal.png'
    raw('portalcolor', f'@plain/{p}', png(tone(van(p)))); raw('portalcolor', f'@clear/{p}', png(tone(got('portal', p))))

    # ---- seasons: grass and leaves take their color from these maps ----------------------
    SEASON = {'autumn': ((214, 142, 48), (222, 96, 30), (190, 70, 30)), 'sakura': ((150, 196, 110), (255, 160, 200), (230, 130, 170)), 'winter': ((214, 232, 240), (196, 222, 236), (180, 196, 204)),
              'alien': ((150, 70, 220), (60, 230, 210), (240, 80, 200)), 'summer': ((96, 214, 48), (52, 190, 40), (190, 170, 60)), 'dead': ((132, 122, 96), (110, 96, 76), (96, 80, 62))}
    for s, cols in SEASON.items():
        for n, c in zip(('grass', 'foliage', 'dry_foliage'), cols):
            raw('season', f'@{s}/{T}colormap/{n}.png', png(draw(256, 256, lambda x, y: (*mix(c, tuple(min(255, v * 5 // 4) for v in c), (x + y) / 512), 255)).convert('RGB').quantize(32).convert('RGB')))

    # ---- rain and snow -------------------------------------------------------------------
    random.seed(11)
    def rain(style, snow):
        im = Image.new('RGBA', (64, 256)); d = ImageDraw.Draw(im)
        if style == 'matrix':
            for c in range(0, 64, 8):
                y0, n = random.randrange(256), random.randrange(60, 150)
                for i in range(0, n, 8):
                    k = 1 - i / n
                    for gy in range(6):
                        for gx in range(5):
                            if random.random() > .5: im.putpixel((c + gx, (y0 - i + gy) % 256), (*((220, 255, 225) if i == 0 else (30, int(255 * (.35 + .65 * k)), 70)), int(90 + 140 * k)))
        else:
            col = {'petals': ((255, 170, 205), (255, 120, 170)), 'stars': ((255, 240, 140), (255, 255, 255)), 'blood': ((190, 10, 20), (255, 50, 50)), 'embers': ((255, 130, 20), (255, 220, 90)), 'neon': (EDGE, (255, 60, 220))}[style]
            for i in range(16 if style in ('petals', 'stars') else 22):
                x, y, c = random.randrange(2, 58), random.randrange(256), (*random.choice(col), 235)
                if style == 'petals': pts = [(0, 0), (1, 0), (2, 0), (0, 1), (1, 1), (2, 1), (3, 1), (1, 2), (2, 2)]
                elif style == 'stars': pts = [(2, 0), (2, 1), (0, 2), (1, 2), (2, 2), (3, 2), (4, 2), (2, 3), (2, 4)]
                elif style == 'embers': pts = [(0, 0), (1, 0), (0, 1), (1, 1)] if i % 3 else [(0, 0)]
                else: pts = [(0, j) for j in range(random.randrange(10, 30))]
                for a, b in pts: im.putpixel((x + a, (y + b) % 256), c)
        return png(im)
    for s in ('petals', 'stars', 'matrix', 'blood', 'embers', 'neon'):
        for n in ('rain', 'snow'): raw('rainstyle', f'@{s}/{T}environment/{n}.png', rain(s, n == 'snow'))

    # ---- paintings: our own small pictures, one per painting --------------------------------
    def scene(kind, seed, w, h):
        R = random.Random(seed); hue = R.random()
        pal = lambda t, l=1: tuple(int(255 * l * (.5 + .5 * math.cos(math.tau * (t + hue + k)))) for k in (0, .33, .67))
        cx, cy, r0 = w * R.uniform(.3, .7), h * R.uniform(.3, .55), min(w, h) * R.uniform(.16, .26)
        def f(x, y):
            u, v, m = x / min(w, h), y / min(w, h), min(w, h)
            star = R.random() > .985
            if kind == 0:   # nebula with a planet
                q = math.hypot(x - cx, y - cy)
                if q < r0: return mix(pal(.1 + noise(y / m * 9, x / m * 2, seed) * .3), (0, 0, 0), ((x - cx) + (y - cy)) / r0 / 2 + .2)
                n = fbm(u * 3, v * 3, seed); return (255, 255, 255) if star else mix((8, 6, 24), pal(n), n * n * 1.8)
            if kind == 1:   # neon sunset
                hz = h * .62
                if y > hz:
                    z = (y - hz + 1) / (h - hz); return (255, 60, 200) if abs(((x - w / 2) / z / m * 6) % 1 - .5) > .42 or (1 / z * 2.2) % 1 < .18 else (24, 6, 40)
                if math.hypot(x - w / 2, y - hz + r0 * .5) < r0 * 1.5 and (y % 4 or y < hz - r0): return mix((255, 230, 90), (255, 50, 140), (y - hz + r0 * 2) / r0 / 2)
                return (255, 255, 255) if star and y < hz / 2 else mix((26, 8, 60), (230, 60, 130), y / hz)
            if kind == 2:   # blocky mountains with aurora
                for k in range(3):
                    if y > h * (.45 + .17 * k) - m * .3 * noise(math.floor(x / 2) / m * 5, k, seed): return mix((60, 90, 130), (8, 14, 28), k / 2)
                a = math.sin(x / m * 5 + seed) * .1 + .25; return (255, 255, 255) if star else mix((8, 12, 40), mix((60, 255, 170), (160, 80, 255), y / h * 2), max(0, 1 - abs(y / h - a) * 5) * (.5 + .5 * noise(x / 2, 0, seed)))
            if kind == 3:   # black hole
                X, Y = (x - w / 2) / m, (y - h / 2) / m; q = math.hypot(X, Y); d = math.hypot(X, Y * 3.4)
                if q < .16 and not (abs(Y) < .025 or 0 < Y < .06 and d < .4): return (0, 0, 0)
                g = math.exp(-abs(q - .19) * 26) + (math.exp(-abs(d - .3) * 7) if d > .17 else 0); return (255, 255, 255) if star and g < .1 else mix((6, 5, 16), (255, 170, 70), g) if g < .8 else mix((255, 170, 70), (255, 250, 225), g - .8)
            c = int(noise(math.floor(x / 4), math.floor(y / 4), seed) * 5) / 5  # mosaic
            return mix(pal(c * .4 + .1), (0, 0, 0), .55 if x % 4 == 0 or y % 4 == 0 else 0)
        return draw(w, h, lambda x, y: (*f(x, y), 255)).convert('RGB').quantize(28, dither=0)
    for i, p in enumerate(q for q in sorted(VAN) if q.startswith(T + 'painting/') and q.endswith('.png') and not q.endswith('/back.png')):
        w, h = van(p).size; put('paintings', p, png(scene((i * 3 + i // 5) % 5, i + 3, w * 2, h * 2)))

    # ---- small caps: lower case letters drawn as small capitals ------------------------------
    CAPS = dict(zip('abcdefghijklmnopqrstuvwxyz', '''.##./#..#/####/#..#/#..# ###./#..#/###./#..#/###. .###/#.../#.../#.../.### ###./#..#/#..#/#..#/###. ####/#.../###./#.../#### ####/#.../###./#.../#... .###/#.../#.##/#..#/.### #..#/#..#/####/#..#/#..# ###/.#./.#./.#./### ..##/...#/...#/#..#/.##. #..#/#.#./##../#.#./#..# #.../#.../#.../#.../#### #...#/##.##/#.#.#/#...#/#...# #...#/##..#/#.#.#/#..##/#...# .##./#..#/#..#/#..#/.##. ###./#..#/###./#.../#... .##./#..#/#..#/#.#./.#.# ###./#..#/###./#.#./#..# .###/#.../.##./...#/###. #####/..#../..#../..#../..#.. #..#/#..#/#..#/#..#/.##. #...#/#...#/.#.#./.#.#./..#.. #...#/#...#/#.#.#/##.##/#...# #..#/#..#/.##./#..#/#..# #...#/.#.#./..#../..#../..#.. ####/..#./.#../#.../####'''.split()))
    im = van(T + 'font/ascii.png')
    for ch, g in CAPS.items():
        X, Y = ord(ch) % 16 * 8, ord(ch) // 16 * 8
        for y in range(8):
            for x in range(8): im.putpixel((X + x, Y + y), (255, 255, 255, 0))
        for y, r in enumerate(g.split('/')):
            for x, c in enumerate(r):
                if c == '#': im.putpixel((X + x, Y + 2 + y), (255, 255, 255, 255))
    put('smallcaps', T + 'font/ascii.png', png(im))

    # ================= PvP ==================================================================
    BAD = 'bad_omen blindness darkness hunger infested instant_damage levitation mining_fatigue nausea oozing poison raid_omen slowness trial_omen unluck weakness weaving wind_charged wither glowing'.split()
    for p in sorted(VAN):
        if p.startswith(T + 'mob_effect/') and p.endswith('.png'):
            v = van(p); c = (255, 60, 60) if p.split('/')[-1][:-4] in BAD else (60, 230, 100)
            for i in range(18):
                for q in ((i, 0), (i, 17), (0, i), (17, i)): v.putpixel(q, (*c, 255))
            put('effects', p, png(v))
    web = van(T + 'block/cobweb.png')
    put('thinweb', T + 'block/cobweb.png', png(draw(16, 16, lambda x, y: web.getpixel((x, y)) if (x == y or x + y == 15 or (abs(x - 7.5) + abs(y - 7.5) in (5, 9) and (x + y) % 2 == 0)) and web.getpixel((x, y))[3] or x in (0, 15) and y in (0, 15) else (225, 232, 236, 255) if x == y or x + y == 15 else None)))
    for p in sorted(VAN):
        if p.startswith(T + 'gui/sprites/boss_bar/') and p.endswith('.png'):
            v = van(p); o = Image.new('RGBA', v.size); o.paste(v.crop((0, 1, v.width, 3)), (0, 1)); put('bossbar', p, png(o))
    for i, c in ((1, (255, 50, 50)), (2, (255, 130, 40)), (3, (255, 220, 50)), (4, (170, 235, 60)), (5, (60, 230, 100))):  # the game calls the best connection ping_5
        p = f'{T}gui/sprites/icon/ping_{i}.png'; v = van(p)
        v.putdata([(*c, a) if a and (r + g + b) > 150 and g > r else (r, g, b, a) for r, g, b, a in v.getdata()]); put('ping', p, png(v))
    def frame(n, c):
        v = van(f'{T}block/{n}.png')
        for f in range(v.height // 16):
            for i in range(16):
                for q in ((i, 0), (i, 15), (0, i), (15, i)): v.putpixel((q[0], q[1] + f * 16), (*mix(c, (0, 0, 0), .2 * (i // 2 % 2)), 255))
        put('steps', f'{T}block/{n}.png', png(v))
        if f'{T}block/{n}.png.mcmeta' in VAN: put('steps', f'{T}block/{n}.png.mcmeta', JAR.read(f'{A}{T}block/{n}.png.mcmeta'))
    for n in ('ice', 'packed_ice', 'blue_ice', 'frosted_ice_0'): frame(n, (40, 160, 255))
    for n in ('soul_sand', 'honey_block_top', 'honey_block_side'): frame(n, (255, 150, 30))
    frame('slime_block', (255, 60, 230)); frame('magma', (255, 40, 40))
    orb = van(T + 'entity/experience_orb.png'); o = Image.new('RGBA', orb.size)
    for y in range(0, 64, 16):
        for x in range(0, 64, 16): o.paste(orb.crop((x, y, x + 16, y + 16)).resize((8, 8), 0), (x + 4, y + 4))
    put('smallxp', T + 'entity/experience_orb.png', png(o))

    # enchanted books: a colored cover, two letters and the level as dots
    KIND = {(255, 70, 70): 'sharpness smite bane_of_arthropods fire_aspect knockback looting sweeping_edge', (70, 150, 255): 'protection fire_protection blast_protection projectile_protection feather_falling thorns respiration aqua_affinity depth_strider frost_walker soul_speed swift_sneak',
            (90, 220, 80): 'power punch flame infinity multishot piercing quick_charge', (190, 90, 255): 'breach density wind_burst lunge', (255, 200, 50): 'efficiency fortune silk_touch lure luck_of_the_sea', (60, 225, 210): 'channeling impaling loyalty riptide',
            (245, 245, 245): 'mending unbreaking', (60, 50, 60): 'binding_curse vanishing_curse'}
    CODE = dict(sharpness='SH', smite='SM', bane_of_arthropods='BA', fire_aspect='FA', knockback='KB', looting='LO', sweeping_edge='SE', protection='PR', fire_protection='FP', blast_protection='BP', projectile_protection='PP', feather_falling='FF', thorns='TH', respiration='RE', aqua_affinity='AQ', depth_strider='DS',
                frost_walker='FW', soul_speed='SS', swift_sneak='SN', power='PO', punch='PU', flame='FL', infinity='IN', multishot='MS', piercing='PI', quick_charge='QC', breach='BR', density='DE', wind_burst='WB', lunge='LU', efficiency='EF', fortune='FO', silk_touch='SI', lure='LR', luck_of_the_sea='LS',
                channeling='CH', impaling='IM', loyalty='LY', riptide='RI', mending='ME', unbreaking='UN', binding_curse='CB', vanishing_curse='CV')
    TINY = {c: ''.join('#' if b == '1' else '.' for b in bits) for c, bits in dict(A='010101111101101', B='110101110101110', C='011100100100011', D='110101101101110', E='111100110100111', F='111100110100100', G='011100101101011', H='101101111101101', I='111010010010111', K='101110100110101', L='100100100100111', M='101111111101101', N='110101101101101', O='010101101101010', P='110101110100100', Q='010101101111011', R='110101110110101', S='011100010001110', T='111010010010010', U='101101101101111', V='101101101101010', W='101101111111101', Y='101101010010010').items()}
    levels = {n.split('/')[-1][:-5]: json.loads(JAR.read(n))['max_level'] for n in JAR.namelist() if n.startswith('data/minecraft/enchantment/') and n.count('/') == 3 and n.endswith('.json')}
    book, cases = van(T + 'item/enchanted_book.png').resize((32, 32), 0), []
    for col, names in KIND.items():
        for n in names.split():
            cov = book.copy(); d = ImageDraw.Draw(cov)
            cov.putdata([(*(min(255, int(c * (.35 + (r + g + b) / 480))) for c in col), a) if a and r > b * 1.25 else (r, g, b, a) for r, g, b, a in cov.getdata()])
            d.rectangle((0, 13, 31, 26), fill=(16, 14, 20, 255)); d.rectangle((0, 13, 31, 13), fill=(*col, 255)); d.rectangle((0, 26, 31, 26), fill=(*col, 255))
            for i, c in enumerate(CODE[n]):
                for k, b in enumerate(TINY[c]):
                    if b == '#': d.rectangle((5 + i * 12 + k % 3 * 3, 15 + k // 3 * 2, 7 + i * 12 + k % 3 * 3, 16 + k // 3 * 2), fill='white')
            for L in range(1, levels.pop(n) + 1):
                im = cov.copy(); d = ImageDraw.Draw(im)
                for i in range(L): d.rectangle((1 + i * 6, 28, 4 + i * 6, 31), fill=(255, 240, 90, 255), outline=(60, 40, 0, 255))
                put('books', f'{T}item/pvp_book_{n}_{L}.png', png(im.quantize(24) if False else im))
                put('books', f'models/item/pvp_book_{n}_{L}.json', J({'parent': 'minecraft:item/generated', 'textures': {'layer0': f'minecraft:item/pvp_book_{n}_{L}'}}))
                cases.append({'when': {f'minecraft:{n}': L}, 'model': {'type': 'minecraft:model', 'model': f'minecraft:item/pvp_book_{n}_{L}'}})
    assert not levels, levels
    put('books', 'items/enchanted_book.json', J({'model': {'type': 'minecraft:select', 'property': 'minecraft:component', 'component': 'minecraft:stored_enchantments', 'cases': cases, 'fallback': {'type': 'minecraft:model', 'model': 'minecraft:item/enchanted_book'}}}))

    # hit sounds, made from sine waves
    def ogg(f, secs):
        n = int(44100 * secs)
        data = b''.join(struct.pack('<h', int(max(-1, min(1, f(i / 44100) * min(1, (n - i) / 600))) * 30000)) for i in range(n))
        with tempfile.TemporaryDirectory() as t:
            subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', '44100', '-ac', '1', '-i', '-', '-map_metadata', '-1', '-fflags', '+bitexact', '-c:a', 'libvorbis', '-q:a', '3', f'{t}/a.ogg'], input=data, check=True)
            return Path(f'{t}/a.ogg').read_bytes()
    S, X = (lambda f, t: math.sin(math.tau * f * t)), math.exp
    rnd = random.Random(5)
    SOUND = {'ding': (lambda t: .6 * X(-t * 9) * (S(1760, t) + .5 * S(3520, t) + .25 * S(5274, t)) / 1.6, .5), 'bell': (lambda t: .6 * (X(-t * 5) * S(1318, t) + .6 * X(-t * 7) * S(2637 * 1.003, t) + .4 * X(-t * 12) * S(3951, t)) / 1.8, .8),
             'click': (lambda t: .8 * X(-t * 160) * (S(2400, t) + .6 * S(5200, t)) / 1.4, .06), 'blip': (lambda t: .32 * (1 if S(880 if t < .05 else 1320, t) > 0 else -1) * (1 if t < .1 else X(-(t - .1) * 40)), .2),
             'bass': (lambda t: .85 * X(-t * 11) * S(150 * (1 - .55 * min(1, t * 6)), t), .35), 'bubble': (lambda t: .6 * X(-t * 22) * math.sin(math.tau * (420 * t + 2600 * t * t)), .18)}
    for k, (f, secs) in SOUND.items(): parts.setdefault('hitsound', {})[f'@{k}/sounds/pvp/hit.ogg'] = 'b64:' + base64.b64encode(ogg(f, secs)).decode()
    one = lambda pitch, vol: {'replace': True, 'sounds': [{'name': 'minecraft:pvp/hit', 'pitch': pitch, 'volume': vol}]}
    parts['hitsound']['@events'] = json.dumps({'entity.player.attack.crit': {**one(1.35, 1), 'subtitle': 'subtitles.entity.player.attack.crit'}, 'entity.player.attack.strong': {**one(1, .8), 'subtitle': 'subtitles.entity.player.attack.strong'},
                                               'entity.player.attack.sweep': {**one(1, .8), 'subtitle': 'subtitles.entity.player.attack.sweep'}, 'entity.player.attack.knockback': {**one(1.15, .8), 'subtitle': 'subtitles.entity.player.attack.knockback'}, 'entity.player.attack.weak': {**one(.8, .5), 'subtitle': 'subtitles.entity.player.attack.weak'}})

    # ================= HvH ===================================================================
    mark = lambda im, n: (im.putpixel((0, 0), (17, 99, n, 2)), im)[1]
    for p in sorted(VAN):
        if p.startswith(T + 'entity/projectiles/') and 'arrow' in p and p.endswith('.png'):
            raw('espshots', f'@plain/{p}', png(mark(van(p), 205)))
            raw('espshots', f'@neon/{p}', png(mark(got('arrows', p) if p in parts['arrows'] else van(p), 205)))
        if p == T + 'entity/trident.png': put('espshots', p, png(mark(van(p), 205)))
        if (p.startswith((T + 'entity/boat/', T + 'entity/chest_boat/')) or p == T + 'entity/minecart.png') and p.endswith('.png'): put('espcarts', p, png(mark(van(p), 206)))
    near = 'gl_Position.z = mix(-gl_Position.w, gl_Position.z, 0.02);'
    for n in ('rendertype_text', 'rendertype_text_intensity'):
        patch('espnames', f'shaders/core/{n}.vsh', ('uniform sampler2D Sampler2;', 'uniform sampler2D Sampler0;\nuniform sampler2D Sampler2;'),
              ('    texCoord0 = UV0;', f'    // HvH: writing in the world, like the name of a sneaking player (maps are 128 pixels wide)\n    if (ProjMat[3][3] == 0.0 && textureSize(Sampler0, 0).x != 128) {near}\n    texCoord0 = UV0;'))
    BUILD = [p[12:-5] for p in VAN if p.startswith('blockstates/') and p.endswith(('_planks.json', '_concrete.json', '_wool.json', '_bricks.json', '_log.json', '_wood.json', '_tiles.json', '_terracotta.json', '_leaves.json')) and 'glazed' not in p] \
        + 'cobblestone mossy_cobblestone smooth_stone bricks polished_granite polished_diorite polished_andesite polished_deepslate polished_blackstone quartz_block smooth_quartz purpur_block prismarine dark_prismarine cobbled_deepslate obsidian'.split()
    for n in sorted(set(BUILD)):
        if f'blockstates/{n}.json' in VAN and f'blockstates/{n}.json' not in parts['xray']: raw('xray', f'@build/blockstates/{n}.json', J({'variants': {'': {'model': 'minecraft:block/pvp_nothing'}}}))
