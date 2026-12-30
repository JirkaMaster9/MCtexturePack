"""Fourth round of parts: new kinds of parts. Used by build_parts.py; everything here is drawn or computed for this site."""
import base64, io, json, math, random, struct, subprocess, tempfile
from pathlib import Path
from PIL import Image, ImageDraw
from extra import A, T, EDGE, noise, fbm, mix, draw, tone

TAU = math.tau


def wrap(x, y, n, seed=0):
    """Noise that repeats after n cells, for tiles."""
    h = lambda i, j: random.Random(i % n * 7919 + j % n * 104729 + seed * 31).random()
    i, j = math.floor(x), math.floor(y)
    s = lambda v: v * v * (3 - 2 * v)
    u, v = s(x - i), s(y - j)
    return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v


def galaxy(x, y, k=18, seed=3):
    n, m = fbm(x / k, y / k, seed), fbm(x / k * .7, y / k * .7, seed + 6)
    if random.Random(int(x) * 991 + int(y) * 77 + seed).random() > .98: return (255, 255, 255)
    return (int(14 + 170 * n * n), int(8 + 60 * m * m), int(40 + 190 * n * m + 60 * m))


def lava(x, y, k=12):
    v = 1 - abs(2 * fbm(x / k, y / k, 5) - 1)
    return mix(mix((40, 8, 6), (255, 72, 5), (v - .55) / .3), (255, 235, 90), (v - .86) / .12)


def art(rows, pal, k=1):
    w, h = max(map(len, rows)), len(rows)
    im = Image.new('RGBA', (w, h))
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c in pal: im.putpixel((x, y), (*pal[c], 255))
    return im.resize((w * k, h * k), 0)


def ogg(f, secs):
    n = int(44100 * secs)
    data = b''.join(struct.pack('<h', int(max(-1, min(1, f(i / 44100) * min(1, (n - i) / 600, i / 40 + .02))) * 30000)) for i in range(n))
    with tempfile.TemporaryDirectory() as t:
        subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', '44100', '-ac', '1', '-i', '-', '-map_metadata', '-1', '-fflags', '+bitexact', '-c:a', 'libvorbis', '-q:a', '3', f'{t}/a.ogg'], input=data, check=True)
        return Path(f'{t}/a.ogg').read_bytes()


def build(parts, put, raw, van, png, patch, JAR, VAN):
    J = lambda o: json.dumps(o).encode()
    H, B, P = T + 'gui/sprites/hud/', T + 'block/', T + 'particle/'
    NEAR = 'gl_Position.z = mix(-gl_Position.w, gl_Position.z, 0.02);'
    anim = lambda t, w: J({'animation': {'frametime': t, 'interpolate': True, 'width': w, 'height': w}})

    # ================= fight ================================================================
    for i in range(8):  # potion swirls as solid spots
        r = 1.6 + 2.4 * math.sin(math.pi * (i + 1) / 9)
        put('swirls', f'{P}effect_{i}.png', png(draw(16, 16, lambda x, y: None if math.hypot(x - 7.5, y - 7.5) > r * 2 else (255, 255, 255, 255) if math.hypot(x - 7.5, y - 7.5) < r * 2 - 1.6 else (120, 120, 120, 255))))

    sobel = '''#version 330

uniform sampler2D InSampler;

layout(std140) uniform SamplerInfo {
    vec2 OutSize;
    vec2 InSize;
};

in vec2 texCoord;

out vec4 fragColor;

// PvP pack: a thicker glow outline
void main() {
    vec2 px = 1.0 / InSize;
    vec4 center = texture(InSampler, texCoord);
    vec3 color = center.rgb;
    float most = center.a, least = center.a;
    for (int y = -3; y <= 3; y++) for (int x = -3; x <= 3; x++) {
        if (x * x + y * y > 10) continue;
        vec4 s = texture(InSampler, texCoord + px * vec2(x, y));
        if (s.a > most) { most = s.a; color = s.rgb; }
        least = min(least, s.a);
    }
    fragColor = vec4(color, most - least > 0.1 ? 1.0 : center.a * %s);
}
'''
    raw('glow', '@thick/shaders/post/entity_sobel.fsh', (sobel % '0.0').encode())
    raw('glow', '@filled/shaders/post/entity_sobel.fsh', (sobel % '0.11').encode())

    DOT = {'dot': ('..#####..', '.#ooooo#.', '#ooooooo#', '#ooooooo#', '#ooooooo#', '#ooooooo#', '#ooooooo#', '.#ooooo#.', '..#####..'),
           'arrow': ('#########', '#ooooooo#', '#ooooooo#', '.#ooooo#.', '.#ooooo#.', '..#ooo#..', '..#ooo#..', '...#o#...', '....#....'),
           'skull': ('.#######.', '#ooooooo#', '#o##o##o#', '#o##o##o#', '#ooo#ooo#', '.#ooooo#.', '.#o#o#o#.', '.#o#o#o#.', '..#####..'),
           'star': ('....#....', '...#o#...', '####o####', '#ooooooo#', '.#ooooo#.', '.#ooooo#.', '#ooo#ooo#', '#o##.##o#', '##.....##')}
    for s, rows in DOT.items():
        for i in range(4): raw('locator', f'@{s}/{H}locator_bar_dot/default_{i}.png', png(art(rows, {'#': (0, 0, 0), 'o': (255, 255, 255)})))

    S, X = (lambda f, t: math.sin(TAU * f * t)), math.exp
    rnd = random.Random(9)
    sq = lambda f, t: 1 if S(f, t) > 0 else -1
    ALARM = {'siren': ((lambda t: .5 * math.sin(TAU * (900 * t + 55 * math.cos(TAU * 6 * t))) * X(-max(0, t - .5) * 8), .8), (lambda t: .45 * sq(180 - 120 * t, t) * X(-t * 5), .4), (lambda t: .5 * math.sin(TAU * (500 * t + 1400 * t * t)) * X(-t * 9), .25)),
             'arcade': ((lambda t: .28 * sq((523, 659, 784, 1047, 1319, 1568)[min(5, int(t / .07))], t) * X(-max(0, t - .4) * 9), .7), (lambda t: .32 * sq((330, 247, 165)[min(2, int(t / .09))], t) * X(-max(0, t - .2) * 10), .4), (lambda t: .25 * sq(700 + 900 * (int(t / .04) % 2), t) * X(-t * 8), .2)),
             'gong': ((lambda t: .55 * (S(196, t) + .7 * S(294.6, t) + .5 * S(447, t) + .4 * S(611, t)) / 2.2 * X(-t * 2.6), 1.6), (lambda t: .6 * (S(110, t) + rnd.uniform(-.5, .5) * X(-t * 30)) * X(-t * 8), .5), (lambda t: .4 * (S(880, t) + .5 * S(1320, t)) / 1.5 * X(-t * 10), .4))}
    for k, sounds in ALARM.items():
        for n, (f, secs) in zip(('pop', 'break', 'pearl'), sounds): parts.setdefault('alarms', {})[f'@{k}/sounds/pvp/{n}.ogg'] = 'b64:' + base64.b64encode(ogg(f, secs)).decode()
    one = lambda n, v: {'replace': True, 'sounds': [{'name': 'minecraft:pvp/' + n, 'volume': v}]}
    parts['alarms']['@events'] = json.dumps({'item.totem.use': {**one('pop', 1), 'subtitle': 'subtitles.item.totem.use'}, 'item.shield.break': {**one('break', 1), 'subtitle': 'subtitles.item.shield.break'},
                                             'entity.ender_pearl.throw': {**one('pearl', .8), 'subtitle': 'subtitles.entity.ender_pearl.throw'}})

    # ================= view =================================================================
    patch('scoreboard', 'shaders/core/rendertype_text.vsh', ('    texCoord0 = UV0;',
          '    // PvP pack: the red scores at the right edge of the screen are gone\n'
          '    if (ProjMat[3][3] != 0.0 && distance(Color.rgb, vec3(1.0, 0.3333, 0.3333)) < 0.01 && (1.0 - gl_Position.x) / ProjMat[0][0] < 26.0 && abs(gl_Position.y) < 0.75) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);\n'
          '    texCoord0 = UV0;'))
    patch('scoreboard', 'shaders/core/gui.fsh', ('    fragColor = color * ColorModulator;',
          '    // PvP pack: the box behind the scoreboard is much clearer\n'
          '    if (color.r + color.g + color.b == 0.0 && color.a > 0.28 && color.a < 0.42) color.a *= 0.3;\n'
          '    fragColor = color * ColorModulator;'))
    for i in range(8):
        v = van(f'{P}spark_{i}.png'); o = Image.new('RGBA', v.size); o.paste(v.resize((3, 3), 0), (2, 2)); put('fireworks', f'{P}spark_{i}.png', png(o))
    v = van(P + 'flash.png'); v.putdata([(r, g, b, a // 8) for r, g, b, a in v.getdata()]); put('fireworks', P + 'flash.png', png(v))

    # ================= blocks ===============================================================
    GROUND = 'grass_block_top dirt coarse_dirt stone cobblestone deepslate deepslate_top sand red_sand gravel netherrack end_stone podzol_top mycelium_top andesite diorite granite tuff blackstone basalt_top crimson_nylium warped_nylium soul_soil moss_block'.split()
    def flat(v):
        px = list(v.getdata()); m = [sum(p[i] for p in px) / len(px) for i in range(3)]
        v.putdata([(*(int(c + (q - c) * .76) for c, q in zip(p, m)), p[3]) for p in px]); return v
    for n in GROUND:
        p = f'{B}{n}.png'; assert p in VAN, n
        calm = flat(van(p)); put('calm', p, png(calm))
        for base, src in (('plain', van(p)), ('calm', calm)):
            for s, k in (('dark', .70), ('light', 1.24)):
                v = src.copy()
                for i in range(16):
                    for q in {(i, 0), (0, i), (i, 15), (15, i)}: v.putpixel(q, (*(min(255, int(c * k + (8 if k > 1 else 0))) for c in v.getpixel(q)[:3]), 255))
                raw('grid', f'@{base}-{s}/{p}', png(v))
    def frame(part, n, c, w=1):
        v = van(f'{B}{n}.png')
        for f in range(v.height // 16):
            for y in range(16):
                for x in range(16):
                    if min(x, y, 15 - x, 15 - y) < w: v.putpixel((x, y + f * 16), (*c, 255))
        put(part, f'{B}{n}.png', png(v))
        if f'{B}{n}.png.mcmeta' in VAN: put(part, f'{B}{n}.png.mcmeta', JAR.read(f'{A}{B}{n}.png.mcmeta'))
    for names, c in (('dispenser_front dispenser_front_vertical dropper_front dropper_front_vertical', (255, 60, 40)), ('observer_front observer_back observer_back_on observer_top piston_top piston_top_sticky piston_side piston_bottom', (255, 150, 30)),
                     ('sculk_sensor_top calibrated_sculk_sensor_top sculk_shrieker_top', (40, 240, 255)), ('target_side target_top note_block', (255, 230, 60)), ('spawner trial_spawner_side_inactive trial_spawner_side_active', (255, 60, 230))):
        for n in names.split():
            assert f'{B}{n}.png' in VAN, n
            frame('redstone', n, c)
    for n in ('ladder', 'scaffolding_side', 'scaffolding_top', 'scaffolding_bottom', 'twisting_vines', 'twisting_vines_plant', 'weeping_vines', 'weeping_vines_plant'):
        put('climb', f'{B}{n}.png', png(tone(van(f'{B}{n}.png'))))
    v = van(B + 'vine.png'); v.putdata([(*(min(255, int(c * 1.9)) for c in (r, g, b)), a) for r, g, b, a in v.getdata()]); put('climb', B + 'vine.png', png(v))

    # ================= interface ============================================================
    parts['slotnumbers'] = {'@base': 'b64:' + base64.b64encode(png(van(H + 'hotbar.png'))).decode()}  # the numbers are written by the site on the chosen hotbar
    FOOD = {
        'burger': (('.........', '..kkkkk..', '.kbbwbbk.', 'kbwbbbwbk', 'kggggggrk', 'kmmmmmmmk', 'kyymyymyk', '.kbbbbbk.', '..kkkkk..'), dict(k=(48, 24, 8), b=(232, 160, 74), w=(255, 236, 190), g=(96, 200, 60), r=(230, 50, 40), m=(110, 56, 28), y=(255, 210, 60))),
        'pizza': (('.........', '.kkkkkkk.', 'kcccccccK'.replace('K', 'k'), 'kyyrryyyk', '.kyrryyk.', '.kyyyryk.', '..kyyrk..', '..kyyk...', '...kk....'), dict(k=(70, 30, 8), c=(214, 140, 60), y=(255, 214, 80), r=(224, 48, 36))),
        'apple': (('....k.g..', '...kkgg..', '.kkrkrkk.', 'krrrrrrrk', 'krwrrrrrk', 'krwrrrrdk', 'krrrrrrdk', '.krrrrdk.', '..kk.kk..'), dict(k=(60, 6, 10), r=(238, 44, 44), d=(176, 16, 30), w=(255, 190, 180), g=(90, 200, 60))),
        'cookie': (('..kkkkk..', '.kcccxck.', 'kcxcccccK'.replace('K', 'k'), 'kccccxcck', 'kcccccccK'.replace('K', 'k'), 'kxccxccdk', 'kcccccxdk', '.kcxcddk.', '..kkkkk..'), dict(k=(66, 34, 10), c=(222, 158, 84), d=(180, 116, 52), x=(84, 44, 18))),
        'bolt': (('....kkkk.', '...kyyyk.', '..kyyyk..', '.kyyykkk.', '.kyyyyyk.', '.kkkyyk..', '..kyyk...', '..kyk....', '..kk.....'), dict(k=(70, 44, 0), y=(255, 226, 50)))}
    full, half = van(H + 'food_full.png'), van(H + 'food_half.png')
    side = lambda im: sum((x - 4) for x in range(9) for y in range(9) if im.getpixel((x, y))[3] > 100)
    right = side(half) > side(full)
    for s, (rows, pal) in FOOD.items():
        im = art(rows, pal); sick = im.copy()
        sick.putdata([(int(r * .55 + g * .15), int(g * .7 + 50), int(b * .4), a) if a else (0, 0, 0, 0) for r, g, b, a in im.getdata()])
        for name, src in (('', im), ('_hunger', sick)):
            raw('foodicons', f'@{s}/{H}food_full{name}.png', png(src))
            cut = src.copy(); cut.putdata([c if (i % 9 >= 4) == right else (0, 0, 0, 0) for i, c in enumerate(src.getdata())]); raw('foodicons', f'@{s}/{H}food_half{name}.png', png(cut))
            void = im.copy(); void.putdata([((0, 0, 0) if sum(c[:3]) < 160 else (44, 40, 44) if not name else (40, 56, 24)) + (255,) if c[3] else (0, 0, 0, 0) for c in im.getdata()]); raw('foodicons', f'@{s}/{H}food_empty{name}.png', png(void))
    ARMOR = {'shield': ('kkkk.kkkk', 'kwwwkwwdk', 'kwwwwwddk', 'kwwwwwddk', 'kwwwwwddk', '.kwwwddk.', '.kwwwddk.', '..kwddk..', '...kkk...'), 'helmet': ('..kkkkk..', '.kwwwwdk.', 'kwwwwwddk', 'kwwwwwddk', 'kwkkwkkdk', 'kwkkwkkdk', 'kwwkwkddk', '.kwkwkdk.', '..k.k.k..'),
             'gem': ('..kkkkk..', '.kwwwddk.', 'kwwwwdddk', 'kkkkkkkkk', '.kwwwddk.', '.kwwwddk.', '..kwwdk..', '...kwk...', '....k....'), 'spike': ('....k....', '...kwk...', '..kwwdk..', '..kwwdk..', '.kwwwddk.', '.kwwwddk.', 'kwwwwwddk', 'kwwwwwddk', 'kkkkkkkkk')}
    for s, rows in ARMOR.items():
        im = art(rows, dict(k=(8, 14, 22), w=EDGE, d=mix((0, 0, 0), EDGE, .62)))
        dark = lambda c: ((0, 0, 0) if sum(c[:3]) < 60 else (46, 50, 56)) + (255,) if c[3] else (0, 0, 0, 0)
        for n, keep in (('full', 9), ('half', 5), ('empty', 0)):
            o = im.copy(); o.putdata([c if i % 9 < keep else dark(c) for i, c in enumerate(im.getdata())]); raw('armoricons', f'@{s}/{H}armor_{n}.png', png(o))

    def xp(style, on):
        def f(x, y):
            e = min(x, y, 363 - x, 9 - y)
            seg = x % 20 < 2
            if style == 'neon': return (*(mix(EDGE, (255, 255, 255), .7) if 3 < y < 6 else EDGE), 255 if e else 160) if on else (*EDGE, 190) if e < 1 else (6, 10, 16, 190)
            if style == 'blocks': return None if seg else (*(mix(EDGE, (255, 255, 255), .45) if y < 3 else EDGE if y < 7 else mix((0, 0, 0), EDGE, .6)), 255) if on else (24, 30, 38, 200)
            if style == 'thin': return None if not 3 < y < 6 else (*EDGE, 255) if on else (0, 0, 0, 150)
            if style == 'lava': return (*(lava(x, y) if on else mix((0, 0, 0), lava(x, y), .16)), 255) if e else (20, 6, 4, 255)
            if style == 'galaxy': return (*(mix(galaxy(x, y, 14), (190, 110, 255), .25) if on else mix((0, 0, 0), galaxy(x, y, 14), .3)), 255) if e else (150, 100, 230, 255) if on else (40, 24, 70, 255)
            if style == 'candy': return (*((255, 255, 255) if (x + y) // 8 % 2 else (240, 60, 90)), 255) if on and e else (90, 16, 40, 255) if e < 1 else (60, 24, 40, 220)
        return f
    for s in ('neon', 'blocks', 'thin', 'lava', 'galaxy', 'candy'):
        for n, on in (('background', 0), ('progress', 1)): raw('xpbar', f'@{s}/{H}experience_bar_{n}.png', png(draw(364, 10, xp(s, on))))

    def tip(style, part):
        def f(x, y):
            x, y = x - 8, y - 8; w = 84; e = min(x, y, w - 1 - x, w - 1 - y)  # the frame stands 8 pixels inside the picture
            if e < 0: return None
            if part == 'background':
                if e < 1: return None
                if style == 'neon': return (5, 9, 15, 235)
                if style == 'gold': return (*mix((34, 25, 12), (14, 11, 8), y / w), 244)
                if style == 'galaxy': return (*mix((0, 0, 0), galaxy(x, y), .7), 246)
                if style == 'lava': return (*mix((0, 0, 0), lava(x, y), .34), 246)
                if style == 'wood': return (*mix((58, 38, 22), (38, 24, 14), noise(x / 14, y / 1.6, 4)), 250)
                if style == 'ice': return (*mix((18, 40, 66), (36, 80, 118), fbm(x / 12, y / 12)), 225)
            c = {'neon': EDGE, 'gold': (240, 186, 60), 'galaxy': (180, 100, 255), 'lava': (255, 110, 20), 'wood': (136, 94, 52), 'ice': (200, 240, 255)}[style]
            if e < 2: return (*(c if e == 1 or style != 'neon' else mix((0, 0, 0), c, .45)), 255)
            if style in ('gold', 'wood', 'ice') and min(x, w - 1 - x) < 5 and min(y, w - 1 - y) < 5 and e == 2: return (*mix(c, (255, 255, 255), .5), 255)
        return f
    for s in ('neon', 'gold', 'galaxy', 'lava', 'wood', 'ice'):
        for n in ('background', 'frame'):
            p = f'{T}gui/sprites/tooltip/{n}.png'
            raw('tooltips', f'@{s}/{p}', png(draw(100, 100, tip(s, n)))); raw('tooltips', f'@{s}/{p}.mcmeta', JAR.read(A + p + '.mcmeta'))
    C = T + 'gui/sprites/container/slot_highlight_'
    put('slotglow', C + 'back.png', png(draw(24, 24, lambda x, y: (*EDGE, 90) if 3 < x < 20 and 3 < y < 20 else None)))
    put('slotglow', C + 'front.png', png(draw(24, 24, lambda x, y: (*(mix(EDGE, (255, 255, 255), .6) if (min(x, 23 - x) < 8 and min(y, 23 - y) < 8) else EDGE), 255) if min(x, y, 23 - x, 23 - y) == 3 else (*EDGE, 110) if min(x, y, 23 - x, 23 - y) == 2 else None)))
    for n in ('back', 'front'): put('slotglow', C + n + '.png.mcmeta', JAR.read(A + C + n + '.png.mcmeta'))

    # ================= looks ================================================================
    K = 4  # elytra at four times the size; u: 0 at the back to 1 at the outside, v: 0 at the shoulder to 1 at the tip
    def wing(style):
        def f(u, v):
            n = fbm(u * 5 + 3, v * 9, 7)
            if style == 'butterfly':
                a, b = math.hypot((u - .30) / .72, (v - .30) / .32), math.hypot((u - .26) / .56, (v - .76) / .25)
                q = min(a, b)
                if q > 1: return None
                if q > .86: return (255, 255, 255) if int((u * 7 + v * 24)) % 2 and q < .95 else (16, 10, 26)
                vein = abs(math.sin(math.atan2(v - (.05 if a < b else .52), u + .1) * 9)) < .16
                return (16, 10, 26) if vein else mix((255, 200, 60), (255, 70, 150), q) if a < b else mix((90, 220, 255), (150, 80, 255), q)
            if style == 'dragon':
                bone = abs(((u * .9 + .12) * 3.2) % 1 - .5) < .07 or v < .06 or u < .05
                edge = .80 + .2 * abs(math.sin((u * 3.2 + .1) * math.pi))
                if v > edge - .28 * (1 - u) * .2: return None
                return mix((60, 50, 70), (120, 104, 136), 1 - v) if bone else mix((128, 26, 170), (34, 8, 52), v * .8 + n * .35)
            if style == 'angel':
                row, col = int(v * 9), 0
                w = .42 + .16 * (1 - v)
                fx = (u * 5 + (row % 2) * .5) % 1; fy = (v * 9) % 1
                if u > .55 + .5 * math.sin(min(1, v * 1.25) * math.pi * .62) or v > .93 + .07 * math.sin(u * 24): return None
                fy = (fy + 1.5 * (fx - .5) ** 2) % 1; k = 1 - .16 * fy - (.2 if fy > .84 else 0)
                return tuple(int(c * k) for c in (255, 252, 244)) if v < .8 else tuple(int(c * k) for c in (255, 232, 170))
            if style == 'phoenix':
                tip = .72 + .28 * noise(u * 9, 1, 5)
                if v > tip: return None
                q = v / tip; fl = noise(u * 9, v * 7, 8)
                return mix(mix((255, 246, 170), (255, 150, 30), q * 1.7), (190, 20, 20), max(0, q * 1.5 - .6 + (fl - .5) * .5))
            if style == 'cyber':
                gx, gy = (u * 10) % 1, (v * 20) % 1
                if v > .97 - .25 * abs(u - .5): return None
                rim = u < .06 or u > .94 or v < .03 or v > .93 - .25 * abs(u - .5)
                trace = gx < .14 and noise(int(u * 10), int(v * 5), 3) > .45 or gy < .14 and noise(int(u * 5), int(v * 20), 4) > .62
                return EDGE if rim or trace else (14, 18, 28)
            if style == 'galaxy':
                return None if v > .98 - .3 * max(0, .4 - u) else (200, 130, 255) if u < .04 or u > .96 or v < .02 else galaxy(u * 40, v * 80, 14)
        return f
    for s in ('dragon', 'butterfly', 'angel', 'phoenix', 'cyber', 'galaxy'):
        g, im = wing(s), Image.new('RGBA', (64 * K, 32 * K))
        for y in range(20 * K):
            for x in range(10 * K):
                c = g((x + .5) / (10 * K), (y + .5) / (20 * K))
                if c: im.putpixel((36 * K + x, 2 * K + y), (*c, 255))
        im.putpixel((0, 0), (17, 99, 203, 2)); im.putpixel((1, 0), (17, 99, 210, 2))
        raw('elytraskin', f'@{s}/{T}entity/equipment/wings/elytra.png', png(im))

    N = 48
    def along(f): return draw(N, N, lambda x, y: f((x + (N - 1 - y)) / (2 * N - 2), (x - (N - 1 - y)) / math.sqrt(2), x, y))
    L = N * math.sqrt(2)
    def rod(u, v, a, b): return (*(a if int(u * 40) % 2 else b), 255) if .02 < u < .62 and abs(v) < 1.7 else None
    def hammer(u, v, x, y):
        q = (u - .74) * L
        if abs(v) < 13 and abs(q) < 8 + (1.5 if abs(v) > 10 else 0): return ((255, 214, 40) if abs(v) > 10 else (255, 80, 70) if q > 3 else (222, 36, 44)) + (255,) if abs(v) < 12 and abs(q) < 7.6 else (96, 12, 20, 255)
        return rod(u, v, (255, 214, 40), (232, 176, 20))
    def lolly(u, v, x, y):
        q = (u - .72) * L; r, a = math.hypot(q, v), math.atan2(q, v)
        if r < 12.5: return (120, 20, 80, 255) if r > 11.6 else (*((255, 255, 255) if (a * 3 / math.pi + r * .28) % 2 < 1 else (255, 70, 150)), 255)
        return rod(u, v, (250, 250, 250), (222, 222, 230))
    def meteor(u, v, x, y):
        q = (u - .73) * L; r = math.hypot(q, v) + 2.4 * noise(x / 3, y / 3, 2)
        if r < 13: return (*(mix(lava(x * 1.5, y * 1.5), (30, 14, 14), (r - 10) / 5)), 255)
        return rod(u, v, (70, 60, 66), (46, 38, 44))
    def storm(u, v, x, y):
        q = (u - .74) * L
        if abs(v) < 12 and abs(q) < 7:
            if abs(v) > 11 or abs(q) > 6: return (40, 46, 58, 255)
            z = abs(q - 3 * math.sin(v * .9)) < 1.1
            return (*(EDGE if z else mix((120, 130, 148), (200, 208, 222), (q + 7) / 14)), 255)
        return rod(u, v, (110, 66, 36), (84, 48, 26))
    for k, f in dict(hammer=hammer, lolly=lolly, meteor=meteor, storm=storm).items(): raw('maceskin', f'@{k}/{T}item/mace.png', png(along(f)))
    steel = lambda k: mix((90, 100, 116), (242, 246, 255), k)
    def battle(u, v, x, y):
        q = (u - .74) * L; w = abs(v)
        if 1.5 < w < 14 and abs(q) < 3 + w * .62 and w < 14.5 - q * q * .035: return (*(EDGE if w > 12.4 - q * q * .035 else steel(.25 + .3 * (q > 0) + .02 * w)), 251)
        if .02 < u < .92 and w < 1.8: return ((96, 60, 34) if int(u * 30) % 2 else (72, 44, 24)) + (255,)
    def guitar(u, v, x, y):
        q = u * L
        a, b = math.hypot(q - 11, v), math.hypot(q - 23, v * 1.25)
        body, hole = a < 10.5 or b < 8.5, math.hypot(q - 19, v) < 3
        if q < 58 and abs(v) < 1.6 and q > 19: return (230, 230, 236, 255) if abs(v) < .4 else (46, 28, 18, 255)
        if body: return (20, 12, 10, 255) if hole else (90, 14, 20, 255) if a > 9.3 and b > 7.3 else (*mix((255, 110, 40), (210, 24, 36), a / 11), 255)
        if 58 <= q < 66 and abs(v) < 3.2: return (30, 20, 16, 255) if abs(v) < 2.4 else (220, 220, 230, 255)
    def cleaver(u, v, x, y):
        q = u * L
        if 30 < q < 60 and -11 < v < 2.5: return None if math.hypot(q - 54, v + 7) < 1.6 else (*(steel(1) if v < -9.4 else steel(.45 + .012 * (q - 30) - .015 * v)), 251)
        if 3 < q <= 30 and abs(v) < 2.2: return (200, 200, 210, 255) if int(q) % 9 == 4 and abs(v) < .8 else (44, 34, 34, 255)
    def fireaxe(u, v, x, y):
        q = u * L
        if 44 < q < 56 and -13 < v < -1 and abs(q - 50) < 2.6 + (-v) * .36: return (*(steel(1) if v < -11 else (226, 34, 34)), 251 if v < -11 else 255)
        if abs(q - 50) < 3 - v * .28 and 1 <= v < 9: return (160, 18, 24, 255)
        if 2 < q < 58 and abs(v) < 1.9: return ((40, 40, 46) if q < 14 else (244, 200, 60)) + (255,)
    for k, f in dict(battle=battle, guitar=guitar, cleaver=cleaver, fireaxe=fireaxe).items():
        for m in ('netherite', 'diamond'): raw('axeskin', f'@{k}/{T}item/{m}_axe.png', png(along(f)))

    def disc(f): return draw(32, 32, lambda x, y: f((x - 15.5) / 14, (y - 15.5) / 14, x, y))
    def star(X, Y, x, y):
        a, r = math.atan2(X, -Y), math.hypot(X, Y); k = abs((a / TAU * 5) % 1 - .5) * 2
        e = .46 + .54 * k ** 1.5
        if r > e: return None
        return (120, 70, 0, 255) if r > e - .12 else (*mix((255, 250, 160), (255, 190, 20), (Y + 1) / 2), 255)
    def burger(X, Y, x, y):
        w = .95 - (.35 * max(0, -Y - .3) ** 1.2 if Y < -.3 else 0)
        if Y < -.05 and math.hypot(X, (Y + .05) / .78) < .95: return (255, 240, 205, 255) if noise(x / 1.6, y / 1.6, 2) > .8 and Y < -.3 else (*mix((246, 184, 92), (206, 126, 50), Y + 1), 255)
        if abs(X) > .97 or Y < -.1: return None
        if -.1 < Y < .08 + .05 * math.sin(X * 14): return (90, 200, 60, 255)
        if Y < .2: return (228, 52, 40, 255)
        if Y < .42: return (104, 54, 28, 255) if Y > .28 or abs((X * 4) % 1 - .5) > .3 else (255, 206, 60, 255)
        if Y < .72 and abs(X) < .92 - max(0, Y - .55): return (222, 150, 68, 255)
    def pizza(X, Y, x, y):
        if not -.8 < Y < .95 or abs(X) > (.95 - Y) * .54: return None
        if Y < -.55: return (*mix((236, 170, 86), (176, 104, 40), abs(X)), 255)
        for a, b in ((-.3, -.25), (.32, -.1), (-.02, .28)):
            if math.hypot(X - a, Y - b) < .19: return (214, 44, 34, 255)
        return (90, 170, 60, 255) if noise(x / 1.5, y / 1.5, 6) > .86 else (255, 208, 76, 255)
    def cookie(X, Y, x, y):
        r = math.hypot(X, Y)
        if r > .97 or math.hypot(X - .75, Y + .75) < .42: return None
        return (74, 38, 16, 255) if noise(x / 3.2, y / 3.2, 11) > .72 else (*mix((236, 176, 100), (172, 108, 48), max(0, (X + Y) * .5 + .35)), 255)
    def gem(X, Y, x, y):
        w = .95 if Y < -.25 else .95 * (1 - (Y + .25) / 1.2)
        if not -.7 < Y < .95 or abs(X) > (w if Y > -.25 else .6 + (Y + .7) * .78): return None
        k = .5 + .25 * (X < -.3) + .35 * (abs(X) < .3 and Y < .2) - .25 * (X > .4) + .2 * (Y < -.3)
        return (*mix((190, 120, 0), (255, 246, 170), k), 255)
    for k, f in dict(burger=burger, pizza=pizza, cookie=cookie, star=star, gem=gem).items(): raw('gappleskin', f'@{k}/{T}item/golden_apple.png', png(disc(f)))

    E = T + 'entity/end_crystal/end_crystal.png'
    base = van(E)
    def cry(style):
        if style == 'color': return tone(base.copy())
        o = Image.new('RGBA', base.size)
        for y in range(64):
            for x in range(128):
                r, g, b, a = base.getpixel((x, y))
                if not a: continue
                k = min(1, (r + g + b) / 640)
                c = {'galaxy': lambda: mix(galaxy(x, y, 9), (230, 170, 255), k * .55), 'gold': lambda: mix((130, 74, 0), (255, 244, 150), k), 'lava': lambda: mix(lava(x, y, 6), (255, 240, 160), k * .35),
                     'disco': lambda: mix(tuple(int(127 + 127 * math.cos(TAU * (random.Random(x // 2 * 31 + y // 2 * 7).random() + q))) for q in (0, .33, .67)), (255, 255, 255), k * .35), 'dark': lambda: mix((8, 8, 12), (225, 30, 50), max(0, k - .35) * 1.6)}[style]()
                o.putpixel((x, y), (*c, a))
        return o
    for s in ('color', 'galaxy', 'gold', 'lava', 'disco', 'dark'):
        raw('crystalskin', f'@{s}/{E}', png(cry(s)))

    F, R = 16, 32  # living blocks: 32 pixels, 16 steps that end where they began
    def living(f):
        o = Image.new('RGBA', (R, R * F))
        o.putdata([(*f(x, y, t / F), 255) for t in range(F) for y in range(R) for x in range(R)])
        return o.convert('RGB').quantize(40, dither=0)
    def stars(x, y, t):
        a, d = wrap(x / 8 + t * 4, y / 8, 4, 1), wrap(x / 8, y / 8 + t * 4, 4, 2)
        h = random.Random(x * 131 + y * 977).random()
        if h > .978: return mix((60, 40, 110), (255, 255, 255), .5 + .5 * math.sin(TAU * (t + h * 50)))
        return mix((8, 5, 20), mix((150, 50, 230), (40, 110, 255), d), (a * d) ** 1.1 * 1.35)
    def veins(col, dark):
        def f(x, y, t):
            v = 1 - abs(2 * (wrap(x / 8 + .3 * math.sin(TAU * t), y / 8, 4, 6) * .6 + wrap(x / 4, y / 4 + .3 * math.cos(TAU * t), 8, 7) * .4) - 1)
            return mix(mix(dark, col, (v - .72) / .2), (255, 255, 255), (v - .93) / .1 * (.5 + .5 * math.sin(TAU * (t + (x + y) / 32))))
        return f
    def code(x, y, t):
        c = x // 4; s = random.Random(c * 17).randrange(32); at = (y - t * 32 * (1 + c % 2) - s) % 32
        lit = random.Random(x * 7 + y // 2 * 91).random() > .45 and x % 4 < 3
        return mix((3, 10, 6), (70, 255, 120) if at < 29 else (225, 255, 230), (at / 32) ** 2 if lit else .02)
    def shimmer(x, y, t):
        v = wrap(x / 8 + t * 4, y / 8 - t * 4, 4, 9) * .6 + wrap(x / 4, y / 4, 8, 3) * .4
        return mix(mix((60, 130, 240), (150, 215, 255), v), (255, 255, 255), max(0, v - .72) * 3)
    def crystal(x, y, t):
        d = wrap(x / 5.333, y / 5.333, 6, 12); g = .5 + .5 * math.sin(TAU * (t + d * 2))
        return mix(mix((90, 50, 160), (190, 130, 250), d), (255, 225, 255), g * d * .7)
    for n, f in (('obsidian', stars), ('crying_obsidian', veins((200, 60, 255), (12, 6, 22))), ('netherite_block', veins((255, 96, 10), (28, 22, 24))), ('black_concrete', code), ('blue_ice', shimmer), ('amethyst_block', crystal)):
        put('living', f'{B}{n}.png', png(living(f))); put('living', f'{B}{n}.png.mcmeta', anim(3, R))

    def moon(style):
        def f(x, y):
            X, Y = (x - 31.5) / 15, (y - 31.5) / 15; r = math.hypot(X, Y); halo = max(0, .30 - .22 * (r - 1)) if r > 1 else 0
            fade = max(0, 1 - max(abs(x - 31.5), abs(y - 31.5)) / 32)
            glow = lambda c: tuple(int(v * halo * fade) for v in c)
            shade = .72 + .28 * max(0, -X * .5 - Y * .5 + .4)
            if style == 'smile':
                if r > 1: return glow((255, 230, 120))
                eye = math.hypot(abs(X) - .36, (Y + .25) * .7) < .13; mouth = .5 < math.hypot(X, Y) < .66 and Y > .16
                return (40, 24, 0) if eye or mouth else tuple(int(c * shade) for c in (255, 226, 80))
            if style == 'skull':
                Yj = Y + .12
                head = math.hypot(X, Yj * 1.05) < .95 or abs(X) < .55 and 0 < Y < 1.08
                if not head: return glow((210, 220, 255))
                eye = math.hypot(abs(X) - .38, Y + .05) < .24; nose = abs(X) < .10 and .25 < Y < .42; teeth = Y > .72 and abs((X * 5) % 1 - .5) > .38
                return (4, 4, 10) if eye or nose or teeth else tuple(int(c * shade) for c in (238, 240, 250))
            if style == 'saturn':
                q, ring = math.hypot(X, Y) / .72, math.hypot(X * .95 + Y * .3, (Y - X * .32) * 3.3)
                front = Y - X * .32 > 0
                if 1.1 < ring < 1.72 and (front or q > 1) and not 1.38 < ring < 1.44: return tuple(int(c * (.95 if ring < 1.38 else .7)) for c in (240, 210, 160))
                if q < 1: return tuple(int(c * shade) for c in mix((250, 206, 130), (200, 130, 70), .5 + .5 * math.sin((Y - X * .32) * 13)))
                return glow((255, 200, 130))
            if style == 'cheese':
                if r > 1: return glow((255, 210, 90))
                hole = noise(X * 3 + 9, Y * 3 + 5, 21) > .68
                return tuple(int(c * shade) for c in ((216, 150, 30) if hole else (255, 208, 70)))
            if style == 'blood':
                if r > 1: return tuple(int(v * halo * fade * 1.6) for v in (255, 20, 10))
                return tuple(int(c * shade * (.65 + .5 * fbm(X * 3 + 5, Y * 3 + 5, 4))) for c in (255, 44, 30))
            if style == 'planet':
                if r > 1: return glow((90, 170, 255))
                n = fbm(X * 2.2 + 6, Y * 2.2 + 9, 6)
                return tuple(int(c * shade) for c in ((250, 252, 255) if fbm(X * 3 + 2, Y * 5 + 1, 14) > .6 else (80, 190, 80) if n > .52 else (44, 110, 235)))
        return f
    for s in ('smile', 'skull', 'saturn', 'cheese', 'blood', 'planet'):
        im = png(draw(64, 64, lambda x, y: (*moon(s)(x, y), 255)))
        for p in sorted(VAN):
            if p.startswith(T + 'environment/celestial/moon/') and p.endswith('.png') and 'new_moon' not in p: raw('moonskin', f'@{s}/{p}', im)

    SOUL = {'ghost': (('..oooo..', '.owwwwo.', 'owwwwwwo', 'owkwwkwo', 'owwwwwwo', 'owwwwwwo', 'owwowwwo', 'oo.oo.oo'), dict(o=(150, 170, 220), w=(255, 255, 255), k=(30, 30, 50))),
            'skull': (('.kkkkkk.', 'kwwwwwwk', 'kwkkwkwk'.replace('kwkkwkwk', 'kkkwwkkk'), 'kkkwwkkk', 'kwwkkwwk', '.kwwwwk.', '.kwkkwk.', '..k..k..'), dict(k=(20, 16, 24), w=(245, 245, 240))),
            'heart': (('.kk..kk.', 'krrkkrrk', 'krwrrrrk', 'krrrrrrk', 'krrrrrrk', '.krrrrk.', '..krrk..', '...kk...'), dict(k=(90, 0, 20), r=(255, 60, 90), w=(255, 220, 225))),
            'star': (('...kk...', '..kyyk..', 'kkkyykkk', 'kyyyyyyk', '.kyyyyk.', '.kyyyyk.', 'kyykkyyk', 'kkk..kkk'), dict(k=(120, 80, 0), y=(255, 230, 70))),
            'coin': (('..kkkk..', '.kyyyyk.', 'kyywwyyk', 'kywyyyyk', 'kywyyyyk', 'kyywwyyk', '.kyyyyk.', '..kkkk..'), dict(k=(130, 80, 0), y=(255, 200, 40), w=(255, 245, 180)))}
    for s, (rows, pal) in SOUL.items():
        im = art(rows, pal, 2)
        for i in range(4):
            o = im.copy()
            if i: o = Image.new('RGBA', (16, 16)); z = 16 - i * 4; o.paste(im.resize((z, z), 0), (i * 2, i * 2))
            raw('deathfx', f'@{s}/{P}pvp_poof_{i}.png', png(o))
    put('deathfx', 'particles/poof.json', J({'textures': [f'minecraft:pvp_poof_{i}' for i in (0, 0, 0, 1, 1, 2, 3)]}))
    patch('endportal', 'shaders/core/rendertype_end_portal.fsh', ('    fragColor = apply_fog(vec4(color, 1.0)', '    color = vec3(@COLOR@) * dot(color, vec3(0.5, 0.7, 0.6)) * 1.5 + vec3(0.6) * pow(max(color.g, color.b), 3.0);\n    fragColor = apply_fog(vec4(color, 1.0)'))

    # the End has its own sky box, drawn in one fixed dark grey, which is how the shader knows it
    sky = parts['sky']
    parts['endsky'] = {k: sky[k] for k in sky if k[0] == '@' and k not in ('@head', '@main')}
    parts['endsky']['@fsh'] = '''#version 330

#moj_import <minecraft:dynamictransforms.glsl>
#moj_import <minecraft:globals.glsl>

uniform sampler2D Sampler0;

in vec2 texCoord0;
in vec4 vertexColor;
in vec3 endDir;

out vec4 fragColor;

''' 
    parts['endsky']['@end'] = '''
void main() {
    vec4 color = texture(Sampler0, texCoord0) * vertexColor;
    if (distance(vertexColor.rgb, vec3(0.1569)) < 0.004 && dot(endDir, endDir) > 2500.0) {
        vec3 d = normalize(endDir);
        color = vec4(pvpSky(normalize(vec3(d.x, abs(d.y), d.z)), GameTime * 1200.0), 1.0);
    }
    if (color.a == 0.0) discard;
    fragColor = color * ColorModulator;
}
'''
    s = JAR.read(A + 'shaders/core/position_tex_color.vsh').decode()
    for a, b in (('out vec4 vertexColor;', 'out vec4 vertexColor;\nout vec3 endDir;'), ('    texCoord0 = UV0;', '    endDir = Position;\n    texCoord0 = UV0;')):
        assert a in s; s = s.replace(a, b)
    put('endsky', 'shaders/core/position_tex_color.vsh', s.encode())

    # ================= HvH ==================================================================
    TAME = 'allay armadillo axolotl bat bear bee camel cat chicken cow dolphin fish fox frog goat horse iron_golem llama nautilus panda parrot pig rabbit sheep sniffer snow_golem squid strider tadpole turtle villager wandering_trader wolf copper_golem'.split()
    seen = set()
    for p in sorted(VAN):
        q = p.split('/')
        if p.startswith(T + 'entity/') and p.endswith('.png') and q[2].replace('.png', '') in TAME:
            v = van(p); v.putpixel((0, 0), (17, 99, 207, 2)); put('esptame', p, png(v)); seen.add(q[2].replace('.png', ''))
    print('no pictures for', set(TAME) - seen)
    patch('espparticles', 'shaders/core/particle.vsh', ('    texCoord0 = UV0;', f'    if (ProjMat[3][3] == 0.0) {NEAR} // HvH: particles in front of everything\n    texCoord0 = UV0;'))
    patch('espmining', 'shaders/core/rendertype_crumbling.vsh', ('    texCoord0 = UV0;', f'    {NEAR} // HvH: cracks in front of everything\n    texCoord0 = UV0;'))
