"""HvH and decor parts. Used by build_parts.py; everything here is drawn or written for this site."""
import io, json, math, random
from pathlib import Path
from PIL import Image, ImageDraw

A = 'assets/minecraft/'
GLSL = Path(__file__).parent / 'glsl'
glsl = lambda n: (GLSL / f'{n}.glsl').read_text()


def build(put, raw, van, png, patch, JAR, VAN):
    J = lambda o: json.dumps(o).encode()

    # ---- HvH ------------------------------------------------------------------------
    # Marker pixels in the unused corner of a texture tell the entity shader what it draws:
    # 202 not a player, 203 armor, 204 end crystal (201 is a hostile mob, see mobwalls)
    mark = lambda n: (17, 99, n, 2)
    for p in sorted(VAN):
        if not p.startswith('textures/entity/') or not p.endswith('.png'):
            continue
        armor = '/equipment/humanoid' in p or '/equipment/wings' in p
        if armor or ('/player/' not in p and '/chest/' not in p and 'shield' not in p and van(p).size == (64, 64)):
            v = van(p)
            v.putpixel((0, 0), mark(203 if armor else 202))
            if p.endswith(('/netherite.png', '/elytra.png')):
                v.putpixel((1, 0), (17, 99, 210, 2))  # so that armorfx still finds it
            put('espplayers', p, png(v))
    raw('espcrystals', '@plain', png(stamp(van('textures/entity/end_crystal/end_crystal.png'), mark(204))))
    S0 = ('uniform sampler2D Sampler1;', 'uniform sampler2D Sampler0;\nuniform sampler2D Sampler1;')
    near = 'gl_Position.z = mix(-gl_Position.w, gl_Position.z, 0.02);'
    patch('esp', 'shaders/core/entity.vsh', S0,
          ('out vec4 overlayColor;', 'out vec4 overlayColor;\nout vec2 pvpQuad;\nflat out int pvpEsp;'),
          ('    texCoord0 = UV0;\n',
           '    // HvH: players (64x64 textures without a marker), armor and crystals in front of everything\n'
           '    ivec4 espMark = ivec4(texelFetch(Sampler0, ivec2(0), 0) * 255.0 + 0.5);\n'
           '    bool espKnown = espMark.r == 17 && espMark.g == 99 && espMark.a == 2;\n'
           '    pvpEsp = 0;\n'
           '    if (@PLAYERS@ && ((espKnown && espMark.b == 203) || (!espKnown && textureSize(Sampler0, 0) == ivec2(64)))) pvpEsp = 1;\n'
           '    if (@CRYSTALS@ && espKnown && espMark.b == 204) pvpEsp = 2;\n'
           '    if (@SHOTS@ && espKnown && espMark.b == 205) pvpEsp = 3;\n'
           '    if (@TAME@ && espKnown && espMark.b == 207) pvpEsp = 5;\n'
           '    if (@CARTS@ && espKnown && espMark.b == 206) pvpEsp = 4;\n'
           '    if (ProjMat[3][3] != 0.0) pvpEsp = 0; // not in menus\n'
           '    if (length(Position) < 2.0) pvpEsp = 0; // not your own arm\n'
           f'    if (pvpEsp > 0) {near}\n'
           '    int espCorner = gl_VertexID & 3;\n'
           '    pvpQuad = vec2(espCorner == 1 || espCorner == 2 ? 1.0 : 0.0, espCorner >= 2 ? 1.0 : 0.0);\n'
           '    texCoord0 = UV0;\n'))
    GL = ('#moj_import <minecraft:dynamictransforms.glsl>\n', '#moj_import <minecraft:dynamictransforms.glsl>\n#moj_import <minecraft:globals.glsl>\n')
    patch('esp', 'shaders/core/entity.fsh', GL,
          ('in vec4 overlayColor;', 'in vec4 overlayColor;\nin vec2 pvpQuad;\nflat in int pvpEsp;'),
          ('FogRenderDistanceStart, FogRenderDistanceEnd, FogColor);\n',
           'FogRenderDistanceStart, FogRenderDistanceEnd, FogColor);\n'
           '    if (pvpEsp > 0) {\n'
           '        vec3 espColor = pvpEsp == 1 ? vec3(@PCOLOR@) : pvpEsp == 2 ? vec3(@CCOLOR@) : pvpEsp == 3 ? vec3(@SCOLOR@) : pvpEsp == 5 ? vec3(@TCOLOR@) : vec3(@BCOLOR@);\n'
           '        int espStyle = pvpEsp == 1 ? @PSTYLE@ : pvpEsp == 2 ? @CSTYLE@ : 0; // 0 frame, 1 as it is, 2 tinted, 3 one color, 4 rainbow, 5 pulse, 6 lines only, 7 galaxy, 8 hologram\n'
           '        vec2 espEdge = min(pvpQuad, 1.0 - pvpQuad) / max(fwidth(pvpQuad), 0.0001);\n'
           '        vec3 espBase = texture(Sampler0, texCoord0).rgb * 0.9;\n'
           '        bool espRim = min(espEdge.x, espEdge.y) < 1.6;\n'
           '        float espLight = 0.62 + 0.5 * dot(espBase, vec3(0.3333));\n'
           '        if (espStyle == 6 && !espRim) discard;\n'
           '        if (espStyle == 4) espColor = clamp(abs(fract((gl_FragCoord.x + gl_FragCoord.y) / ScreenSize.y * 1.5 - GameTime * 600.0 + vec3(0.0, 0.6667, 0.3333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);\n'
           '        if (espStyle == 5) espLight *= 0.75 + 0.35 * sin(GameTime * 7200.0);\n'
           '        if (espStyle == 7) {\n'
           '            vec2 espAt = gl_FragCoord.xy / ScreenSize.y * 9.0;\n'
           '            float espWave = 0.5 + 0.25 * sin(espAt.x * 2.1 + GameTime * 1500.0) + 0.25 * sin(espAt.y * 2.7 - espAt.x + GameTime * 1100.0);\n'
           '            vec2 espCell = floor(gl_FragCoord.xy / 3.0);\n'
           '            float espStar = fract(sin(dot(espCell, vec2(12.9898, 78.233))) * 43758.5453);\n'
           '            espColor = mix(vec3(0.10, 0.03, 0.25), mix(vec3(0.75, 0.2, 1.0), vec3(0.2, 0.7, 1.0), espWave), 0.25 + 0.7 * espWave) + step(0.97, espStar);\n'
           '            espLight = max(espLight, 0.8);\n'
           '        }\n'
           '        if (espStyle == 8) {\n'
           '            if (!espRim && fract(gl_FragCoord.y / 5.0 - GameTime * 2400.0) < 0.45) discard;\n'
           '            espLight = espRim ? 1.3 : 0.5 + 0.4 * dot(espBase, vec3(0.3333));\n'
           '        }\n'
           '        vec3 espPlain = max(fragColor.rgb, espBase);\n'
           '        fragColor.rgb = espStyle == 1 ? espPlain : espStyle == 2 ? mix(espPlain, espColor, 0.45) : espStyle >= 3 && espStyle != 6 ? espColor * espLight : mix(espPlain, espColor, espRim ? 0.95 : 0.35);\n'
           '    }\n'))
    big = ('    // HvH: textures from the big shared sheets are items, chests, shulker boxes, beds and signs\n'
           f'    if (ProjMat[3][3] == 0.0 && textureSize(Sampler0, 0).x >= 256) {near}\n')
    patch('espitems', 'shaders/core/entity.vsh', S0, ('    texCoord0 = UV0;\n', big + '    texCoord0 = UV0;\n'))
    patch('espitems', 'shaders/core/rendertype_item_entity_translucent_cull.vsh',
          ('uniform sampler2D Sampler2;', 'uniform sampler2D Sampler0;\nuniform sampler2D Sampler2;'), ('    texCoord0 = UV0;\n', big + '    texCoord0 = UV0;\n'))

    # X-ray: plain ground has no shape, ores draw all six sides
    ground = '''stone deepslate granite diorite andesite tuff calcite gravel dirt coarse_dirt rooted_dirt grass_block podzol mycelium sand red_sand sandstone
    red_sandstone clay mud moss_block netherrack basalt smooth_basalt blackstone soul_sand soul_soil end_stone dripstone_block crimson_nylium warped_nylium
    terracotta white_terracotta orange_terracotta yellow_terracotta brown_terracotta red_terracotta light_gray_terracotta snow_block packed_ice cobbled_deepslate
    infested_stone infested_deepslate'''.split()
    put('xray', 'models/block/pvp_nothing.json', J({'textures': {'particle': 'minecraft:block/stone'}, 'elements': []}))
    for n in ground:
        assert f'blockstates/{n}.json' in VAN, n
        put('xray', f'blockstates/{n}.json', J({'variants': {'': {'model': 'minecraft:block/pvp_nothing'}}}))
    sides = ('down', 'up', 'north', 'south', 'west', 'east')
    put('xray', 'models/block/pvp_xray.json', J({'ambientocclusion': False, 'textures': {'particle': '#side', 'end': '#side'}, 'elements': [
        {'from': [0, 0, 0], 'to': [16, 16, 16], 'shade': False, 'light_emission': 15, 'faces': {s: {'texture': '#end' if s in ('up', 'down') else '#side'} for s in sides}}]}))
    ores = [p[12:-5] for p in sorted(VAN) if p.startswith('blockstates/') and p.endswith('_ore.json')] + ['ancient_debris']
    for n in ores:
        t = {'side': f'minecraft:block/{n}'} if n != 'ancient_debris' else {'side': 'minecraft:block/ancient_debris_side', 'end': 'minecraft:block/ancient_debris_top'}
        put('xray', f'models/block/pvp_xray_{n}.json', J({'parent': 'minecraft:block/pvp_xray', 'textures': t}))
        put('xray', f'blockstates/{n}.json', J({'variants': {'': {'model': f'minecraft:block/pvp_xray_{n}'}}}))

    # ---- decor: skies and title screens ----------------------------------------------
    raw('sky', '@common', glsl('sky').encode())
    for n in ('purple', 'void', 'galaxy', 'aurora', 'synth', 'blood', 'matrix', 'candy', 'emerald', 'eclipse'):
        raw('sky', '@' + n, glsl('sky_' + n).encode())
    raw('sky', '@head', b'''#version 330

#moj_import <minecraft:fog.glsl>
#moj_import <minecraft:globals.glsl>
#moj_import <minecraft:dynamictransforms.glsl>

in float sphericalVertexDistance;
in float cylindricalVertexDistance;
in vec3 skyDir;

out vec4 fragColor;

''')
    raw('sky', '@main', b'''
void main() {
    vec4 plain = apply_fog(ColorModulator, sphericalVertexDistance, cylindricalVertexDistance, 0.0, FogSkyEnd, FogSkyEnd, FogSkyEnd, FogColor);
    float light = max(ColorModulator.r, max(ColorModulator.g, ColorModulator.b));
    float show = skyDir.y < -80.0 ? 0.0 : @NIGHT@ ? 1.0 - smoothstep(0.12, 0.55, light) : 1.0;
    vec3 own = show > 0.0 ? pvpSky(normalize(skyDir), GameTime * 1200.0) : vec3(0.0);
    fragColor = vec4(mix(plain.rgb, own, show), 1.0);
}
''')
    put('sky', 'shaders/core/sky.vsh', b'''#version 330

#moj_import <minecraft:fog.glsl>
#moj_import <minecraft:dynamictransforms.glsl>
#moj_import <minecraft:projection.glsl>

in vec3 Position;

out float sphericalVertexDistance;
out float cylindricalVertexDistance;
out vec3 skyDir;

void main() {
    vec3 pos = Position;
    if (pos.y > 0.0) pos.y -= 0.16 * length(pos.xz); // the flat vanilla sky ends above the horizon, tilt it down
    gl_Position = ProjMat * ModelViewMat * vec4(pos, 1.0);
    sphericalVertexDistance = fog_spherical_distance(pos);
    cylindricalVertexDistance = fog_cylindrical_distance(pos);
    skyDir = pos;
}
''')
    raw('menus', '@common', glsl('menu').encode())
    for n in ('blackhole', 'synth', 'vortex', 'matrix', 'city', 'ocean', 'volcano', 'sakura', 'nebula', 'snow', 'warp', 'forest'):
        raw('menus', '@' + n, glsl('menu_' + n).encode())
    raw('menus', '@head', b'#version 330\n\n#moj_import <minecraft:globals.glsl>\n\nflat in float camTurns;\n\nout vec4 fragColor;\n\n')
    raw('menus', '@main', b'''
void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * ScreenSize) / ScreenSize.y;
    vec3 c = menuScene(uv, fract(camTurns));
    c = 1.0 - exp(-c * 1.35);
    fragColor = vec4(c * (1.0 - 0.35 * dot(uv, uv)) + (mnHash(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}
''')
    raw('menus', '@vsh', b'''#version 330

#moj_import <minecraft:dynamictransforms.glsl>
#moj_import <minecraft:projection.glsl>

in vec3 Position;
flat out float camTurns;

void main() {
    gl_Position = ProjMat * ModelViewMat * vec4(Position, 1.0);
    vec3 forward = -vec3(ModelViewMat[0][2], ModelViewMat[1][2], ModelViewMat[2][2]);
    camTurns = atan(forward.x, forward.z) / 6.2831853 + 0.5;
}
''')

    # ---- decor: effects inside armor, weapons and shields -----------------------------
    fx = glsl('fx')
    raw('fx', '@fx', fx.encode())
    GL = ('#moj_import <minecraft:dynamictransforms.glsl>\n', '#moj_import <minecraft:dynamictransforms.glsl>\n#moj_import <minecraft:globals.glsl>\n')
    VOID = ('\nvoid main() {', '\n' + fx + '\nvoid main() {')
    use = lambda when, mode: (f'    if ({when}) color.rgb = pvpFx({mode}, texture(Sampler0, texCoord0).rgb, gl_FragCoord.xy / ScreenSize.y, GameTime * 1200.0);\n')
    lit = '#ifndef EMISSIVE\n    color *= lightMapColor;\n#endif\n'
    corner = 'ivec4(texelFetch(Sampler0, ivec2(1, 0), 0) * 255.0 + 0.5) == ivec4(17, 99, 210, 2)'
    glow = 'abs(texture(Sampler0, texCoord0).a - 0.9843) < 0.0015'
    patch('armorfx', 'shaders/core/entity.fsh', GL, VOID, (lit, lit + use(corner, '@MODE@')))
    for part in ('weaponfx',):
        patch(part, 'shaders/core/entity.fsh', GL, VOID, (lit, lit + use(glow, '@MODE@')))
        patch(part, 'shaders/core/rendertype_item_entity_translucent_cull.fsh', GL, VOID, ('    fragColor = apply_fog(', use(glow, '@MODE@') + '    fragColor = apply_fog('))
    patch('shieldfx', 'shaders/core/entity.fsh', GL, VOID, (lit, lit + use('abs(texture(Sampler0, texCoord0).a - 0.9765) < 0.0015', '@MODE@')))
    for p in ('humanoid/netherite', 'humanoid_leggings/netherite', 'wings/elytra'):
        v = van(f'textures/entity/equipment/{p}.png')
        v.putpixel((1, 0), (17, 99, 210, 2))
        put('armorfx', f'textures/entity/equipment/{p}.png', png(v))
    for m in ('netherite', 'diamond'):
        for t in ('sword', 'axe', 'pickaxe', 'spear', 'spear_in_hand'):
            weapon(put, van, png, VAN, f'textures/item/{m}_{t}.png')
    weapon(put, van, png, VAN, 'textures/item/mace.png')
    weapon(put, van, png, VAN, 'textures/item/trident.png')
    for n in ('shield_base', 'shield_base_nopattern'):
        v = van(f'textures/entity/{n}.png')
        q = v.load()
        for y in range(1, 23):
            for x in [*range(2, 12), *range(15, 25)]:  # front and back
                if 1 < y < 22:
                    q[x, y] = (*q[x, y][:3], 249)
        put('shieldfx', f'textures/entity/{n}.png', png(v))
    patch('glintcolor', 'shaders/core/glint.fsh', VOID,
          ('    fragColor = vec4(color.rgb * fade, color.a);',
           '    float glintLight = max(color.r, max(color.g, color.b));\n'
           '    vec2 glintAt = gl_FragCoord.xy / ScreenSize.y;\n'
           '    float glintTime = GameTime * 1200.0;\n'
           '    vec3 glintTint = vec3(@COLOR@);\n'
           '    if (@MODE@ == 0) glintTint = pvpHue(glintAt.x + glintAt.y - glintTime * 0.33);\n'
           '    if (@MODE@ == 1) { // void: violet, magenta and cyan with small sparks\n'
           '        float glintWave = pvpNoise(glintAt * 5.0 + glintTime * 0.4);\n'
           '        glintTint = mix(mix(vec3(0.45, 0.15, 1.0), vec3(1.0, 0.25, 0.85), smoothstep(0.2, 0.6, glintWave)), vec3(0.2, 0.9, 1.0), smoothstep(0.6, 0.85, glintWave));\n'
           '        vec2 glintCell = gl_FragCoord.xy / 7.0;\n'
           '        float glintSpark = pvpHash(floor(glintCell));\n'
           '        vec2 glintDot = abs(fract(glintCell) - 0.5);\n'
           '        if (glintSpark > 0.95) glintTint += vec3(2.5) * step(glintDot.x * glintDot.y, 0.012) * pow(max(0.0, sin(glintTime * 2.0 + glintSpark * 900.0)), 8.0);\n'
           '    }\n'
           '    fragColor = vec4(glintTint * glintLight * 1.5 * fade, color.a);'))

    # ---- decor: particles, drawn in cyan so the site can recolor them ------------------
    N = 64
    for f in range(8):
        im = Image.new('RGBA', (N, N))
        for y in range(N):
            for x in range(N):
                X, Y = (x + .5) / N * 2 - 1, (y + .5) / N * 2 - 1
                r, a = math.hypot(X, Y * 1.9 + .25), (math.atan2(Y * 1.9 + .25, X) + math.pi * 2) % (math.pi * 2)
                head = .25 + f / 7 * 2.9                       # the blade travels along the arc
                back = (head - a)
                if 0 <= back < 1.9 and Y * 1.9 + .25 > -.05:
                    w = .30 * (1 - back / 1.9) * math.sin(min(1, back * 5) * math.pi / 2) * (1 - max(0, f - 5) * .3)
                    d = abs(r - .80) / max(w, .001)
                    if d < 1:
                        c = (255, 255, 255) if d < .35 else (150, 240, 255) if d < .65 else (64, 220, 255)
                        im.putpixel((N - 1 - x, y), (*c, 255))
        put('slash', f'textures/particle/sweep_{f}.png', png(im))
    random.seed(7)
    rays = [(random.random() * math.tau, .5 + random.random() * .5, random.choice((1, 1, 2))) for _ in range(26)]
    for f in range(16):
        im = Image.new('RGBA', (N, N))
        d = ImageDraw.Draw(im)
        t = f / 15
        R = 30 * (1 - (1 - t) ** 3)
        w = max(0, 7 * (1 - t) ** 1.5)
        for y in range(N):
            for x in range(N):
                r = math.hypot(x - 31.5, y - 31.5)
                if abs(r - R) < w and pvp_noise(x, y, f) > t * .9:
                    im.putpixel((x, y), (255, 255, 255, 255) if abs(r - R) < w * .3 else (120, 235, 255, 255) if r < R else (64, 220, 255, 255))
        for a, s, z in rays:
            r = 31 * s * (1 - (1 - t) ** 2)
            if t < .85:
                x, y = 31.5 + math.cos(a) * r, 31.5 + math.sin(a) * r
                d.rectangle((x, y, x + z, y + z), fill=(170, 245, 255, 255) if t < .4 else (64, 220, 255, 255))
        put('boom', f'textures/particle/explosion_{f}.png', png(im))
    SHAPES = {
        'heart': ('.##...##.', '####.####', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....', '.........'),
        'skull': ('.#######.', '#########', '#..###..#', '#..###..#', '####.####', '.#######.', '..#.#.#..', '..#####..', '.........'),
        'star': ('....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '.###.###.', '.##...##.', '.#.....#.'),
        'bolt': ('....####.', '...####..', '..####...', '.#######.', '....###..', '...###...', '..###....', '.##......', '#........'),
    }
    for k, rows in SHAPES.items():
        for name, col in (('critical_hit', {'heart': (255, 70, 90), 'skull': (245, 245, 250), 'star': (255, 225, 60), 'bolt': (120, 225, 255)}[k]), ('enchanted_hit', (255, 255, 255))):
            im = Image.new('RGBA', (16, 16))
            pts = {(x + 3, y + 3) for y, r in enumerate(rows) for x, c in enumerate(r) if c == '#'}
            for x, y in {(x + a, y + b) for x, y in pts for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))}:
                im.putpixel((x, y), (20, 12, 24, 255))
            for x, y in pts:
                im.putpixel((x, y), (*(min(255, c + 60) if y < 6 else c for c in col), 255))
            raw('critstyle', f'@{k}/textures/particle/{name}.png', png(im))

    # ---- decor: animated textures (work in vanilla and with Sodium) --------------------
    hue = lambda h: tuple(int(255 * min(1, max(0, abs((h + k) % 1 * 6 - 3) - 1))) for k in (0, 2 / 3, 1 / 3))
    anim = lambda t=2, w=None, h=None: J({'animation': {'frametime': t, 'interpolate': True, **({'width': w, 'height': h} if w else {})}})
    F = 16
    sel = Image.new('RGBA', (24, 23 * F))
    for f in range(F):
        for y in range(23):
            for x in range(24):
                e = min(x, y, 23 - x, 22 - y)
                if e < 2:
                    sel.putpixel((x, y + f * 23), (*(c if e else c * 3 // 4 for c in hue(math.atan2(y - 11, x - 11.5) / math.tau + f / F)), 255))
    put('rgb', 'textures/gui/sprites/hud/hotbar_selection.png', png(sel))
    put('rgb', 'textures/gui/sprites/hud/hotbar_selection.png.mcmeta', anim(2, 24, 23))
    bar = van('textures/gui/sprites/hud/experience_bar_progress.png')
    W, H = bar.size
    xp = Image.new('RGBA', (W, H * F))
    for f in range(F):
        for y in range(H):
            for x in range(W):
                a = bar.getpixel((x, y))
                if a[3]:
                    k = .55 + .45 * max(a[:3]) / 255
                    xp.putpixel((x, y + f * H), (*(int(c * k) for c in hue(x / W * 1.5 - f / F)), 255))
    put('rgb', 'textures/gui/sprites/hud/experience_bar_progress.png', png(xp))
    put('rgb', 'textures/gui/sprites/hud/experience_bar_progress.png.mcmeta', anim(2, W, H))
    for n in ('diamond_block', 'gold_block', 'emerald_block', 'netherite_block', 'iron_block', 'lapis_block', 'amethyst_block', 'copper_block', 'redstone_block'):
        v = van(f'textures/block/{n}.png')
        o = Image.new('RGBA', (16, 16 * 20))
        for f in range(20):
            for y in range(16):
                for x in range(16):
                    r, g, b, _ = v.getpixel((x, y))
                    k = max(0, 1 - abs((x + y) - (f * 4 - 6)) / 4)
                    o.putpixel((x, y + 16 * f), tuple(int(c + (255 - c) * k * .75) for c in (r, g, b)) + (255,))
        put('shiny', f'textures/block/{n}.png', png(o))
        put('shiny', f'textures/block/{n}.png.mcmeta', anim(2))
    # sun and moon: the game adds them to the sky, so black is invisible
    s = Image.new('RGBA', (64, 64), (0, 0, 0, 255))
    for y in range(64):
        for x in range(64):
            X, Y = x - 31.5, y - 31.5
            r, a = math.hypot(X, Y), math.atan2(Y, X)
            ring = math.exp(-abs(r - 13) * .9) + .55 * math.exp(-max(0, r - 13) * .16) * (.7 + .3 * math.sin(a * 6 + r * .5)) * (r > 12) + math.exp(-abs(Y) * 1.4) * math.exp(-max(0, abs(X) - 12) * .13) * .9
            if r < 11 and abs(Y) > 1.6:
                ring = 0
            ring *= max(0, 1 - max(abs(X), abs(Y)) / 32) ** .5
            s.putpixel((x, y), (min(255, int(300 * ring)), min(255, int(190 * ring)), min(255, int(90 * ring)), 255))
    put('orbs', 'textures/environment/celestial/sun.png', png(s))
    for p in sorted(VAN):
        if p.startswith('textures/environment/celestial/moon/') and p.endswith('.png'):
            v = van(p)
            v.putdata([(min(255, r * 9 // 10 + 20 * (r > 60)), g * 11 // 20, min(255, b * 6 // 5), a) for r, g, b, a in v.getdata()])
            put('orbs', p, png(v))

    # ---- decor: colors ---------------------------------------------------------------
    # recolored by the site from cyan to the chosen color

    for p in sorted(VAN):
        if p.startswith('textures/gui/sprites/hud/heart/') and p.endswith('.png') and p.split('/')[-1].startswith(('full', 'half', 'hardcore_')):
            put('hearts', p, png(cyan(van(p))))
    for n in ('fire_0', 'fire_1'):
        v = cyan(van(f'textures/block/{n}.png'))
        raw('firecolor', f'@tall/textures/block/{n}.png', png(v))
        put('firecolor', f'textures/block/{n}.png.mcmeta', JAR.read(A + f'textures/block/{n}.png.mcmeta'))
    patch('outline', 'shaders/core/rendertype_lines.fsh',
          ('#moj_import <minecraft:dynamictransforms.glsl>\n', '#moj_import <minecraft:dynamictransforms.glsl>\n#moj_import <minecraft:globals.glsl>\n'),
          ('    fragColor = apply_fog(',
           '    // the frame around the block you look at is the only see-through black line\n'
           '    if (vertexColor.a < 0.6 && vertexColor.r + vertexColor.g + vertexColor.b < 0.02) {\n'
           '        vec3 hue = clamp(abs(fract((gl_FragCoord.x + gl_FragCoord.y) / ScreenSize.y * 1.5 - GameTime * 600.0 + vec3(0.0, 0.6667, 0.3333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);\n'
           '        color = vec4(@RAINBOW@ ? hue : vec3(@COLOR@), 1.0);\n    }\n'
           '    fragColor = apply_fog('))
    patch('outline', 'shaders/core/rendertype_lines.vsh',
          ('* LineWidth / ScreenSize', '* (Color.a < 0.6 && Color.r + Color.g + Color.b < 0.02 ? LineWidth * 1.8 : LineWidth) / ScreenSize'))
    for i in range(8):  # totem pop: confetti in the game's own green and yellow, bigger and in shapes
        im = Image.new('RGBA', (16, 16))
        d, q = ImageDraw.Draw(im), 1 + (7 - i if i > 3 else i + 3)
        c = 7.5
        if i % 2:
            d.polygon([(c, c - q), (c + q * .35, c - q * .35), (c + q, c), (c + q * .35, c + q * .35), (c, c + q), (c - q * .35, c + q * .35), (c - q, c), (c - q * .35, c - q * .35)], fill='white')
        else:
            d.line((c - q, c, c + q, c), fill='white', width=2)
            d.line((c, c - q, c, c + q), fill='white', width=2)
        for x, y in ((0, 0), (15, 0), (0, 15), (15, 15)):  # marks the corners for the shader below
            im.putpixel((x, y), (17, 99, 77, 2))
        put('confetti', f'textures/particle/glitter_{i}.png', png(im))
    # the game fixes the particle size in code, so the shader moves the four corners outwards
    patch('confetti', 'shaders/core/particle.vsh',
          ('uniform sampler2D Sampler2;', 'uniform sampler2D Sampler0;\nuniform sampler2D Sampler2;'),
          ('    gl_Position = ProjMat * ModelViewMat * vec4(Position, 1.0);',
           '    // PvP pack: bigger totem pop\n'
           '    vec4 eye = ModelViewMat * vec4(Position, 1.0);\n'
           '    int id = gl_VertexID % 4;\n'
           '    vec2 way = vec2(id < 2 ? 1.0 : -1.0, id == 1 || id == 2 ? 1.0 : -1.0);\n'
           '    vec4 mark = texelFetch(Sampler0, ivec2(round(UV0 * vec2(textureSize(Sampler0, 0)))) - ivec2(way.x > 0.0, way.y < 0.0), 0);\n'
           '    if (ivec4(round(mark * 255.0)) == ivec4(17, 99, 77, 2)) eye.xy += way * 0.22;\n'
           '    gl_Position = ProjMat * eye;'))

    # ---- decor: our own dark style ------------------------------------------------------
    def curve(points):
        return [next(int(b0 + (b1 - b0) * (v - a0) / (a1 - a0)) for (a0, b0), (a1, b1) in zip(points, points[1:]) if a0 <= v <= a1) for v in range(256)]

    def shade(v, table, tint=(1, 1, 1), limit=22):
        v.putdata([(*(min(255, int(table[(r + g + b) // 3] * t)) for t in tint), a) if max(r, g, b) - min(r, g, b) <= limit else (r, g, b, a) for r, g, b, a in v.getdata()])
        return v
    DARK = curve([(0, 4), (55, 12), (85, 17), (139, 25), (198, 40), (255, 72)])
    for p in sorted(VAN):
        if not p.endswith('.png') or 'icon' in p:
            continue
        # panels and slots only; arrows, flames and symbols keep their colors
        if (p.startswith('textures/gui/container/') and 'enchanting_table_book' not in p) or p in ('textures/gui/advancements/window.png', 'textures/gui/recipe_book.png', 'textures/gui/demo_background.png') \
                or p.startswith(('textures/gui/sprites/container/slot', 'textures/gui/sprites/recipe_book/', 'textures/gui/sprites/container/creative_inventory/', 'textures/gui/sprites/container/inventory/effect',
                                 'textures/gui/sprites/widget/button', 'textures/gui/sprites/widget/slider', 'textures/gui/sprites/widget/tab', 'textures/gui/sprites/container/villager/scroller',
                                 'textures/gui/sprites/advancements/tab')) \
                or p in ('textures/gui/sprites/hud/hotbar.png', 'textures/gui/sprites/hud/hotbar_offhand_left.png', 'textures/gui/sprites/hud/hotbar_offhand_right.png'):
            put('darkgui', p, png(shade(van(p), DARK, (.94, 1, 1.12))))
            if p + '.mcmeta' in VAN:
                put('darkgui', p + '.mcmeta', JAR.read(A + p + '.mcmeta'))
    text = ('vertexColor = Color *',
            '// PvP pack: dark grey screen titles become light so they read on dark glass\n    vec4 tint = Color;\n'
            '    if (all(lessThan(abs(Color.rgb - vec3(64.0 / 255.0)), vec3(0.002)))) tint.rgb = vec3(225.0 / 255.0);\n    vertexColor = tint *')
    for n in ('rendertype_text', 'rendertype_text_intensity'):
        patch('darkgui', f'shaders/core/{n}.vsh', text)

    BLACK = curve([(0, 4), (60, 22), (120, 48), (180, 92), (255, 190)])
    for p in sorted(VAN):
        if p.startswith('textures/item/netherite_') and p.endswith('.png') and not any(k in p for k in ('ingot', 'scrap', 'upgrade')):
            put('blacknetherite', p, png(shade(van(p), BLACK, limit=255)))
    for k in ('humanoid', 'humanoid_leggings'):
        put('blacknetherite', f'textures/entity/equipment/{k}/netherite.png', png(shade(van(f'textures/entity/equipment/{k}/netherite.png'), BLACK, limit=255)))
    STONE = curve([(0, 2), (128, 58), (255, 110)])
    for n in ('obsidian', 'bedrock', 'crying_obsidian'):
        put('darkblocks', f'textures/block/{n}.png', png(shade(van(f'textures/block/{n}.png'), STONE if n == 'bedrock' else curve([(0, 2), (60, 22), (255, 200)]), limit=255 if n == 'bedrock' else 60)))
    c = van('textures/entity/end_crystal/end_crystal.png')
    c.putdata([(*[min(255, (r + g + b) // 3 * 5 // 4)] * 3, a) for r, g, b, a in c.getdata()])
    put('whitecrystal', 'textures/entity/end_crystal/end_crystal.png', png(c))
    c = van('textures/item/end_crystal.png')
    c.putdata([(*[min(255, (r + g + b) // 3 * 5 // 4)] * 3, a) for r, g, b, a in c.getdata()])
    put('whitecrystal', 'textures/item/end_crystal.png', png(c))


def cyan(v, sat=.75):
    out = []
    for r, g, b, a in v.getdata():
        m, n = max(r, g, b), min(r, g, b)
        k = (m - n) / m if m else 0
        if k < .3 or m < 40:
            out.append((r, g, b, a))
        else:
            k = min(sat, k)
            out.append((int(m * (1 - k)), int(m * (1 - k * .22)), m, a))
    v.putdata(out)
    return v


def pvp_noise(x, y, f):
    return random.Random((x // 2) * 971 + (y // 2) * 31).random()


def stamp(im, px, at=(0, 0)):
    im.putpixel(at, px)
    return im


def weapon(put, van, png, VAN, p):
    if p not in VAN:
        return
    v = van(p)
    v.putdata([(r, g, b, 251) if a > 200 and not r - b > 28 else (r, g, b, a) for r, g, b, a in v.getdata()])
    put('weaponfx', p, png(v))
