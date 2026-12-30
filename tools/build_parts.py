#!/usr/bin/env python3
"""Turn the three Edge packs (made for 26.2) into the 1.21.11 parts used by the website.

usage: build_parts.py PVP_ZIP GUI_ZIP MENU_ZIP VANILLA_1.21.11_JAR OUT_DIR

Writes one JSON file per part: {"path inside assets/minecraft": text | "b64:..."}.
Item definitions and stack-count models are generated in the browser (builder.js),
because several parts change the same item and have to be combined.
"""
import base64, io, json, os, re, sys, zipfile
from PIL import Image

PVP, GUI, MENU, JAR = (zipfile.ZipFile(p) for p in sys.argv[1:5])
OUT = sys.argv[5]
A = 'assets/minecraft/'
os.makedirs(OUT, exist_ok=True)
VAN = {n[len(A):] for n in JAR.namelist() if n.startswith(A)}


def files(z):
    return {n[len(A):] for n in z.namelist() if n.startswith(A) and not n.endswith('/')}


P, G, M = files(PVP), files(GUI), files(MENU)
parts, used = {}, set()


def enc(path, raw):
    if path.endswith('.json') or path.endswith('.mcmeta'):
        return json.dumps(json.loads(raw), separators=(',', ':'))
    if path.endswith(('.fsh', '.vsh', '.glsl', '.txt')):
        return raw.decode('utf8')
    return 'b64:' + base64.b64encode(raw).decode()


def png(im):
    b = io.BytesIO()
    im.save(b, 'PNG', optimize=True)
    return b.getvalue()


def van(path):
    return Image.open(io.BytesIO(JAR.read(A + path))).convert('RGBA')


def edge(path):
    return Image.open(io.BytesIO(PVP.read(A + path))).convert('RGBA')


def put(part, path, raw):
    parts.setdefault(part, {})[path] = enc(path, raw)


def take(part, z, names, pattern, rename=None):
    hit = sorted(n for n in names if re.fullmatch(pattern, n))
    assert hit, (part, pattern)
    for n in hit:
        used.add((id(z), n))
        put(part, rename(n) if rename else n, z.read(A + n))


def skip(pattern, z=PVP, names=P):
    for n in names:
        if re.fullmatch(pattern, n):
            used.add((id(z), n))


def over(base, top):
    out = base.copy()
    out.alpha_composite(top)
    return out


# ---- PvP: straight copies ------------------------------------------------
T = 'textures/'
take('crits', PVP, P, T + r'particle/(critical_hit|enchanted_hit)\.png')
take('attack', PVP, P, T + r'gui/sprites/hud/(crosshair|hotbar)_attack_indicator_.*')
take('arrows', PVP, P, T + r'entity/projectiles/arrow\.png')
take('crystals', PVP, P, T + r'entity/(projectiles/wind_charge|end_crystal/end_crystal)\.png')
take('mace', PVP, P, r'(models|textures)/item/edge_mace_.*')
take('wither', PVP, P, T + r'gui/sprites/hud/heart/.*')
take('fire', PVP, P, T + r'block/(soul_)?fire_.*')
take('smallshield', PVP, P, r'models/item/shield(_blocking)?\.json')
take('smalltotem', PVP, P, r'models/item/totem_of_undying\.json')
take('smallitems', PVP, P, r'models/(item/(handheld|generated|handheld_rod|handheld_mace|spear_in_hand|'
     r'trident_in_hand|bow|crossbow)|block/block)\.json')
crumbs = [n for n in P if n.startswith('models/item/') and b'edge_transparent' in PVP.read(A + n)]
take('crumbs', PVP, P, '|'.join(map(re.escape, crumbs)) + r'|textures/item/edge_transparent\.png')
take('overlays', PVP, P, T + r'misc/(pumpkinblur|vignette|nausea|underwater|powder_snow_outline)\.png(\.mcmeta)?')
take('shadow', PVP, P, T + r'misc/shadow\..*')
take('weather', PVP, P, T + r'environment/.*')
take('portal', PVP, P, T + r'block/nether_portal\..*')
take('beams', PVP, P, T + r'entity/(beacon/beacon_beam|end_crystal/end_crystal_beam)\.png',
     lambda n: n.replace('entity/beacon/', 'entity/'))
take('hook', PVP, P, T + r'entity/fishing/fishing_hook\.png', lambda n: n.replace('fishing/', ''))
take('water', PVP, P, T + r'block/water_.*')
take('explosions', PVP, P, T + r'particle/(explosion|big_smoke|generic)_.*')
take('particles', PVP, P, T + r'particle/(sweep|gust|small_gust|spell|effect|spark|bubble_pop)_.*|' + T + r'particle/damage\.png')
take('glint', PVP, P, T + r'misc/enchanted_glint_armor\..*')
take('traps', PVP, P, r'(models|textures)/block/.*pressure_plate.*')

# ---- PvP: redrawn for 1.21.11, where solid blocks ignore see-through overlays ----
for n in sorted(P):
    m = re.fullmatch(r'textures/block/edge_frame_(.*)\.png', n)
    if m:
        sides = ['ancient_debris_side', 'ancient_debris_top'] if m[1] == 'ancient_debris' else [m[1]]
        for s in sides:
            put('ores', f'textures/block/{s}.png', png(over(van(f'textures/block/{s}.png'), edge(n))))
put('hazards', 'textures/block/powder_snow.png',
    png(over(van('textures/block/powder_snow.png'), edge('textures/block/edge_powder_snow_frame.png'))))
for i in (1, 2, 3):
    p = f'textures/block/sweet_berry_bush_stage{i}.png'
    v = van(p)
    red = Image.blend(v, Image.new('RGBA', v.size, (225, 40, 50, 255)), .45)
    red.putalpha(v.getchannel('A'))
    put('hazards', p, png(red))
wire = van('textures/block/tripwire.png')
wire.putdata([(255, 40, 40, 255) if a else (0, 0, 0, 0) for *_, a in wire.getdata()])
put('traps', 'textures/block/tripwire.png', png(wire))

# own cobweb outline: vanilla cross plus a white frame on every side of the block
web = Image.new('RGBA', (16, 16))
for i in range(16):
    for x, y in ((i, 0), (i, 15), (0, i), (15, i)):
        web.putpixel((x, y), (255, 255, 255, 255) if (x + y) % 4 < 2 else (205, 225, 235, 255))
put('traps', 'textures/block/pvp_cobweb_frame.png', png(web))
cross = json.loads(JAR.read(A + 'models/block/cross.json'))['elements']
for e in cross:
    for f in e['faces'].values():
        f['texture'] = '#cross'
planes = []
for axis, (f1, f2) in enumerate((('west', 'east'), ('down', 'up'), ('north', 'south'))):
    for at in (0.01, 15.99):
        lo, hi = [0, 0, 0], [16, 16, 16]
        lo[axis] = hi[axis] = at
        planes.append({'from': lo, 'to': hi, 'shade': False,
                       'faces': {f: {'uv': [0, 0, 16, 16], 'texture': '#frame'} for f in (f1, f2)}})
put('traps', 'models/block/cobweb.json', json.dumps({
    'ambientocclusion': False,
    'textures': {'cross': 'minecraft:block/cobweb', 'particle': 'minecraft:block/cobweb',
                 'frame': 'minecraft:block/pvp_cobweb_frame'},
    'elements': cross + planes}).encode())

# own bow and crossbow draw colours: recolour the string of the vanilla frames
DRAW = {'bow_pulling_0': (255, 45, 45), 'bow_pulling_1': (255, 220, 40), 'bow_pulling_2': (50, 255, 80),
        'crossbow_pulling_0': (255, 45, 45), 'crossbow_pulling_1': (255, 150, 30),
        'crossbow_pulling_2': (255, 230, 40), 'crossbow_arrow': (50, 255, 80)}
for name, col in DRAW.items():
    v = van(f'textures/item/{name}.png')
    base = van('textures/item/' + ('bow' if name.startswith('bow') else 'crossbow_standby') + '.png')
    grey = lambda q: q[3] and max(q[:3]) - min(q[:3]) < 14
    o = Image.new('RGBA', v.size)
    for y in range(16):
        for x in range(16):
            q = v.getpixel((x, y))
            if grey(q) and base.getpixel((x, y)) != q:
                k = .55 + .45 * max(q[:3]) / 255
                o.putpixel((x, y), tuple(int(c * k) for c in col) + (255,))
    put('bow', f'textures/item/pvp_draw_{name}.png', png(o))
    put('bow', f'models/item/{name}.json', json.dumps({
        'parent': 'minecraft:item/' + name.split('_')[0],
        'textures': {'layer0': f'minecraft:item/{name}', 'layer1': f'minecraft:item/pvp_draw_{name}'}}).encode())
put('bow', 'models/item/pvp_bow_nocked.json',
    b'{"parent":"minecraft:item/bow","textures":{"layer0":"minecraft:item/bow_pulling_0"}}')

# smaller totem sparkles: the vanilla sprite in the middle of a bigger empty one
for i in range(8):
    c = Image.new('RGBA', (32, 32))
    c.paste(van(f'textures/particle/glitter_{i}.png'), (12, 12))
    put('smalltotem', f'textures/particle/glitter_{i}.png', png(c))

# respawn anchor: charge level readable from the side (1 red ... 4 green)
for n, col in enumerate(((255, 60, 60), (255, 160, 40), (255, 235, 60), (70, 255, 100)), 1):
    p = f'textures/block/respawn_anchor_side{n}.png'
    v = van(p)
    for x in range(1, 15):
        v.putpixel((x, 1), (15, 10, 25, 255))
        v.putpixel((x, 4), (15, 10, 25, 255))
    for b in range(4):
        for x in range(3):
            for y in (2, 3):
                v.putpixel((1 + b * 4 - (b > 2) + x if b < 3 else 12 + x, y), (*col, 255) if b < n else (45, 35, 60, 255))
    put('anchor', p, png(v))

# quieter sounds, by volume instead of replacement recordings
S = lambda names, vol, sub: {'replace': True, 'subtitle': 'subtitles.' + sub,
                             'sounds': [{'name': s, 'volume': vol} for s in names]}
put('sounds', 'sounds.json', json.dumps({
    'entity.generic.explode': S([f'random/explode{i}' for i in range(1, 5)], .3, 'entity.generic.explode'),
    'weather.rain': S([f'ambient/weather/rain{i}' for i in range(1, 5)], .06, 'weather.rain'),
    'weather.rain.above': S([f'ambient/weather/rain{i}' for i in range(5, 9)], .06, 'weather.rain'),
    'entity.player.hurt_on_fire': S([f'entity/player/hurt/fire_hurt{i}' for i in range(1, 4)], .35, 'entity.player.hurt_on_fire'),
}).encode())


# ---- shaders: small patches on the 1.21.11 originals ------------------------
def patch(part, path, *subs):
    s = JAR.read(A + path).decode()
    for a, b in subs:
        assert s.count(a) == 1, (path, a, s.count(a))
        s = s.replace(a, b)
    put(part, path, s.encode())


for path in ('shaders/core/entity.fsh', 'shaders/core/rendertype_item_entity_translucent_cull.fsh'):
    s = JAR.read(A + path).decode()
    if 'overlayColor.a);' not in s:
        continue
    patch('hitflash', path,
          ('    color.rgb = mix(overlayColor.rgb, color.rgb, overlayColor.a);',
           '    // PvP pack: strong hurt flash, drawn after lighting; the white creeper flash is untouched\n'
           '    bool pvpHurt = overlayColor.a < 0.99 && overlayColor.r > 0.5 && overlayColor.g < 0.45 && overlayColor.b < 0.45;\n'
           '    if (!pvpHurt) color.rgb = mix(overlayColor.rgb, color.rgb, overlayColor.a);'),
          ('    fragColor = apply_fog(',
           '#ifndef NO_OVERLAY\n    if (pvpHurt) color.rgb = mix(color.rgb, vec3(@COLOR@), @STRENGTH@);\n#endif\n'
           '    fragColor = apply_fog('))
patch('fullbright', 'shaders/core/lightmap.fsh',
      ('    fragColor = vec4(color, 1.0);',
       '    // PvP pack: lift every light level, keep the Darkness effect\n'
       '    color = max(color, vec3(0.82) - vec3(lightmapInfo.DarknessScale));\n    fragColor = vec4(color, 1.0);'))
patch('blockparticles', 'shaders/core/particle.fsh',
      ('    if (color.a < 0.1) {',
       '    // PvP pack: block-break particles come from the big block atlas\n'
       '    ivec2 atlas = textureSize(Sampler0, 0);\n    if (color.a < 0.1 || max(atlas.x, atlas.y) >= 1024) {'))
assert PVP.read(A + 'shaders/include/fog.glsl').split(b'apply_fog')[0] == JAR.read(A + 'shaders/include/fog.glsl').split(b'apply_fog')[0]
take('nofog', PVP, P, r'shaders/include/fog\.glsl')
for f in ('rendertype_text', 'rendertype_text_intensity'):
    patch('containers', f'shaders/core/{f}.vsh',
          ('vertexColor = Color *',
           '// PvP pack: dark grey screen titles become light so they read on dark glass\n'
           '    vec4 tint = Color;\n'
           '    if (all(lessThan(abs(Color.rgb - vec3(64.0 / 255.0)), vec3(0.002)))) tint.rgb = vec3(225.0 / 255.0);\n'
           '    vertexColor = tint *'))

# ---- GUI and menu -------------------------------------------------------------
gui = lambda part, pat: take(part, GUI, {n for n in G if n in VAN}, T + pat)
gui('hotbar', r'gui/sprites/hud/.*')
gui('containers', r'gui/(container/.*|recipe_book\.png|sprites/(container|recipe_book)/.*)')
gui('widgets', r'gui/(?!container/|recipe_book\.png|sprites/(hud|container|recipe_book)/|sprites/toast/(recipe|tutorial)\.).*')
skip(T + r'gui/sprites/toast/(recipe|tutorial)\..*', GUI, G)  # the game writes dark text on these two, unreadable on dark glass
take('panorama', MENU, M, r'shaders/core/panorama\..*|textures/gui/title/background/.*')
take('loading', MENU, M, r'shaders/core/(gui|position_tex_color)\..*')
take('title', MENU, M, r'texts/.*|textures/gui/title/edition\.png')

# ---- data for the parts that builder.js generates ---------------------------------
J = lambda z, n: json.loads(z.read(A + n))
swap = lambda o, a, b: json.loads(json.dumps(o).replace(a, b))
items, groups = {}, {}
for n in sorted(P):
    if not n.startswith('items/') or n not in VAN or b'count/' not in PVP.read(A + n):
        continue
    k = n[6:-5]
    d = J(PVP, n)['model']
    v = J(JAR, n)['model']
    assert v['type'] == 'minecraft:model' and set(v) <= {'type', 'model', 'tints'}, k
    fb = d['fallback']
    rd = fb['models'][1] if fb['type'].endswith('composite') else fb
    ents = rd['entries']
    top = len(ents) + 1
    assert [e['threshold'] for e in ents] == list(range(2, top + 1)), k
    first = ents[0]['model']['model'].split(':')[1]
    assert all(e['model']['model'] == f'minecraft:{first[:-1]}{i}' for i, e in enumerate(ents, 2)), k
    base = J(PVP, f'models/count/base/{k}.json')
    rec = {'m': v['model'], 'max': top}
    if 'tints' in v:
        rec['tints'] = v['tints']
    assert base['parent'] == v['model'], k
    disp = json.dumps(base['display'])
    global_disp = groups.setdefault('display', base['display'])
    assert base['display'] == global_disp, k
    if fb['type'].endswith('composite'):
        g = first.split('/')[1]
        rec['g'] = g
        groups.setdefault(g, None)
    else:
        t = J(PVP, f'models/{first}.json')
        assert t['parent'] == f'minecraft:count/base/{first.split("/")[2]}'
        rec['tex'] = t['textures']
        rec['tex'] = {a: b.replace('count/2', 'count/{n}') for a, b in rec['tex'].items()}
        for i in range(2, top + 1):
            got = J(PVP, f'models/{first[:-1]}{i}.json')['textures']
            assert got == {a: b.replace('{n}', str(i)) for a, b in rec['tex'].items()}, (k, i)
    items[k] = rec
for g in [x for x in groups if x != 'display']:
    t = PVP.read(f'{A}models/count/{g}/2.json').decode()
    tpl = t.replace('block/count/2"', 'block/count/{n}"')
    for i in range(2, 65):
        assert PVP.read(f'{A}models/count/{g}/{i}.json').decode() == tpl.replace('{n}', str(i)), (g, i)
    groups[g] = json.loads(tpl)
take('count', PVP, P, r'textures/(item|block)/count/.*')
parts['count']['@items'] = items
parts['count']['@groups'] = groups

# vanilla definitions of everything with a durability bar, plus the few specials
defs = {}
for n in sorted(P):
    if n.startswith('items/') and n in VAN and b'minecraft:damage' in PVP.read(A + n):
        defs[n[6:-5]] = J(JAR, n)['model']
for k in ('enchanted_golden_apple', 'golden_apple', 'ender_pearl', 'wind_charge', 'experience_bottle', 'end_crystal',
          'arrow', 'spectral_arrow', 'golden_carrot', 'cooked_beef', 'firework_rocket', 'chorus_fruit', 'fire_charge',
          'cobweb', 'snowball', 'egg'):
    defs[k] = J(JAR, f'items/{k}.json')['model']
mace = J(PVP, 'items/mace.json')['model']['fallback']
defs['@mace'] = mace
parts['defs'] = defs

# ---- anything not handled? --------------------------------------------------------
skip(r'(items|models/count|sounds)/.*|models/item/(edge_shield|edge_bow|bow_pulling|crossbow_).*|'
     r'models/block/(?!block\.json|.*pressure).*|textures/(item/edge_(shield|draw)|block/edge_(frame|berry|cobweb|tripwire|powder)).*|'
     r'textures/particle/glitter.*|shaders/.*|textures/gui/sprites/hud/crosshair\.png|textures/block/lava_.*')
left = [n for n in P if (id(PVP), n) not in used] + [n for n in G if (id(GUI), n) not in used and n in VAN]
print('unhandled:', left)
total = 0
for k, v in parts.items():
    s = json.dumps(v, separators=(',', ':'))
    total += len(s)
    open(f'{OUT}/{k}.json', 'w').write(s)
print(len(parts), 'parts', total // 1024, 'KB')

# list of vanilla files, for the validator only
if len(sys.argv) > 6:
    json.dump(sorted(VAN), open(sys.argv[6], 'w'))
