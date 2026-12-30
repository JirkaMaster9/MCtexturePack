#!/usr/bin/env python3
"""Draws docs/icons.png (one 32x32 picture per part outside Cosmetic and HvH, in the order of parts.js) and docs/ground.png.
usage: build_icons.py VANILLA_1.21.11_JAR"""
import base64, io, json, math, random, re, sys, zipfile
from pathlib import Path
from PIL import Image, ImageDraw
D = Path(__file__).parent.parent / 'docs'
jar = zipfile.ZipFile(sys.argv[1])
V = lambda p: Image.open(io.BytesIO(jar.read(f'assets/minecraft/textures/{p}.png'))).convert('RGBA')
P = lambda part, p: Image.open(io.BytesIO(base64.b64decode(json.loads((D / f'data/{part}.json').read_text())[f'textures/{p}.png'][4:]))).convert('RGBA')
order = [i for i, cat in re.findall(r"\{ id: '(\w+)', cat: '(\w+)'", (D / 'parts.js').read_text()) if cat not in ('look', 'hvh')]  # those show their big picture
E = {}


def new(bg=(0, 0, 0, 0)): return Image.new('RGBA', (32, 32), bg)
def big(im, w=32, h=None): return im.resize((w, h or round(im.height * w / im.width)), 0)
def on(c, im, x=0, y=0): c.alpha_composite(im, (x, y)); return c
def tint(im, col):
    o = im.copy()
    o.putdata([(r * col[0] // 255, g * col[1] // 255, b * col[2] // 255, a) for r, g, b, a in im.getdata()])
    return o
def item(name, col=None): i = V('item/' + name); return big(tint(i, col) if col else i)
def frame0(im): return im.crop((0, 0, im.width, im.width))
def no(c):  # small red cross in the corner: this gets removed
    d = ImageDraw.Draw(c)
    d.rectangle((20, 20, 31, 31), fill=(20, 20, 24, 255))
    for i in range(8):
        d.rectangle((22 + i, 22 + i, 23 + i, 23 + i), fill=(255, 75, 65, 255)); d.rectangle((29 - i, 22 + i, 30 - i, 23 + i), fill=(255, 75, 65, 255))
    return c
def shield(col=None, w=16):
    s = V('entity/shield_base_nopattern').crop((1, 1, 13, 23))
    if col:
        ImageDraw.Draw(s).rectangle((1, 1, 10, 20), fill=col)
    return big(s, w)


RED = (255, 70, 70)
E['shieldcd'] = on(new(), shield((31, 91, 255, 255)), 8, 1)
E['shieldlow'] = on(new(), shield((255, 32, 32, 255)), 8, 1)
E['count'] = on(item('ender_pearl'), big(P('count', 'item/count/12')))
E['lowstack'] = on(item('golden_apple', RED), big(P('count', 'item/count/3')))
E['lowdur'] = item('netherite_sword', RED)
E['cooldown'] = on(item('ender_pearl', (110, 110, 125)), Image.new('RGBA', (32, 15), (255, 255, 255, 90)), 0, 17)
c = new(); d = ImageDraw.Draw(c)
d.rectangle((4, 4, 27, 27), fill=(226, 30, 26, 255)); d.rectangle((4, 4, 27, 11), fill=(176, 18, 18, 255))
for x in (8, 19): d.rectangle((x, 15, x + 4, 18), fill=(255, 190, 185, 255))
d.rectangle((12, 22, 19, 24), fill=(140, 10, 10, 255)); E['hitflash'] = c
E['attack'] = on(new(), big(P('attack', 'gui/sprites/hud/hotbar_attack_indicator_progress'), 32))
c = new()
for x, y, k in ((2, 3, 'critical_hit'), (15, 13, 'critical_hit'), (17, 0, 'enchanted_hit'), (0, 17, 'enchanted_hit')):
    on(c, big(tint(P('crits', 'particle/' + k), (255, 240, 110) if k[0] == 'c' else (90, 230, 255)), 15), x, y)
E['crits'] = c
E['bow'] = on(item('bow_pulling_2'), big(P('bow', 'item/pvp_draw_bow_pulling_2')))
a = item('arrow'); q = a.load()
for y in range(32):
    for x in range(14):
        if y > 17 and q[x, y][3]: q[x, y] = (110 + 60 * ((x // 2 + y // 2) % 2), 255, 40, 255)
E['arrows'] = a
E['crystals'] = item('end_crystal', (255, 190, 255))
E['gapple'] = item('golden_apple', (0, 150, 255))
E['mace'] = on(item('mace'), big(P('mace', 'item/edge_mace_breach_overlay')))
E['wither'] = on(on(new(), big(V('gui/sprites/hud/heart/container'), 27), 2, 2), big(P('wither', 'gui/sprites/hud/heart/withered_full'), 27), 2, 2)
c = new(); d = ImageDraw.Draw(c); w = (225, 235, 238, 255)
d.rectangle((4, 12, 9, 19), fill=w); d.polygon([(10, 11), (16, 5), (16, 26), (10, 20)], fill=w); d.rectangle((20, 13, 21, 18), fill=(64, 220, 255, 255))
d.rectangle((24, 10, 25, 21), fill=(80, 100, 108, 255)); d.rectangle((28, 7, 29, 24), fill=(60, 78, 85, 255)); E['sounds'] = c
c = new(); d = ImageDraw.Draw(c)
for r in ((15, 5, 16, 11), (15, 20, 16, 26), (5, 15, 11, 16), (20, 15, 26, 16)): d.rectangle(r, fill='white')
E['crosshair'] = c
E['fire'] = big(frame0(P('fire', 'block/fire_0')))
E['smallshield'] = on(new(), shield(None, 13), 2, 14)
E['smalltotem'] = on(new(), item('totem_of_undying').resize((16, 16), 0), 14, 15)
E['smallitems'] = on(new(), item('netherite_sword').resize((18, 18), 0), 12, 13)
E['crumbs'] = no(item('bread'))
E['overlays'] = no(big(V('block/carved_pumpkin')))
E['explosions'] = no(big(V('particle/explosion_4')))
E['particles'] = on(new(), big(V('particle/sweep_3'), 20), 6, 6)
c = new(); q = V('block/dirt')
for x, y, s in ((3, 5, 6), (14, 2, 5), (22, 9, 6), (8, 16, 7), (2, 25, 4)): on(c, q.crop((x // 2, y // 2, x // 2 + 3, y // 2 + 3)).resize((s, s), 0), x, y)
E['blockparticles'] = no(c)
c = item('netherite_chestplate'); q = c.load()
for y in range(32):
    for x in range(32):
        if q[x, y][3] and (x + y) % 14 < 3: q[x, y] = tuple(min(255, a + b) for a, b in zip(q[x, y][:3], (50, 25, 85))) + (255,)
E['glint'] = c
E['hook'] = no(item('fishing_rod'))
c = new((95, 151, 67, 255)); d = ImageDraw.Draw(c); d.ellipse((5, 10, 26, 22), fill=(45, 80, 30, 255)); E['shadow'] = no(c)
c = new((112, 140, 170, 255)); d = ImageDraw.Draw(c)
for x, y in ((5, 6), (13, 17), (21, 8), (28, 20), (8, 25)): d.line((x, y, x, y + 4), fill=(190, 215, 240, 255))
d.rectangle((20, 3, 25, 8), fill=(255, 240, 150, 255)); E['weather'] = c


def land(sky, far, near):
    c = new(sky); d = ImageDraw.Draw(c)
    for x in range(0, 32, 4):
        d.rectangle((x, 16 - round(4 * math.sin(x * .5)) , x + 3, 31), fill=far); d.rectangle((x, 24 - round(2 * math.sin(x * .8 + 1)), x + 3, 31), fill=near)
    return c


E['nofog'] = land((105, 170, 240, 255), (70, 135, 60, 255), (95, 165, 70, 255))
E['fullbright'] = big(V('block/redstone_lamp_on'))
E['traps'] = on(big(V('block/cobweb')), big(P('traps', 'block/pvp_cobweb_frame')))
E['anchor'] = big(P('anchor', 'block/respawn_anchor_side3'))
E['hazards'] = big(P('hazards', 'block/powder_snow'))
E['ores'] = big(P('ores', 'block/diamond_ore'))
E['water'] = on(big(V('block/sand')), big(tint(frame0(P('water', 'block/water_still')), (63, 118, 228)))); on(E['water'], Image.new('RGBA', (32, 32), (50, 110, 235, 70)))
E['portal'] = on(big(V('block/obsidian')), on(land((60, 20, 25, 255), (110, 40, 40, 255), (85, 25, 30, 255)), big(frame0(P('portal', 'block/nether_portal')))).crop((6, 0, 26, 32)), 6, 0)
c = land((20, 28, 60, 255), (25, 45, 50, 255), (18, 34, 36, 255)); d = ImageDraw.Draw(c); d.rectangle((14, 0, 17, 25), fill=(64, 220, 255, 110)); d.rectangle((15, 0, 16, 25), fill=(225, 252, 255, 255)); E['beams'] = c
c = land((105, 170, 240, 255), (70, 135, 60, 255), (95, 165, 70, 255)); on(c, big(P('hotbar', 'gui/sprites/hud/hotbar').crop((0, 0, 32, 22)), 32), 0, 6); on(c, P('hotbar', 'gui/sprites/hud/hotbar_selection'), 0, 5); on(c, V('item/netherite_sword'), 4, 9); E['hotbar'] = c
c = land((105, 170, 240, 255), (70, 135, 60, 255), (95, 165, 70, 255)); E['containers'] = on(c, P('containers', 'gui/container/inventory').crop((0, 134, 32, 166)))
c = new((24, 44, 52, 255)); b = P('widgets', 'gui/sprites/widget/button'); h = P('widgets', 'gui/sprites/widget/button_highlighted')
for y, k in ((2, b), (17, h)): on(c, k.crop((0, 0, 14, 20)).resize((14, 13), 0), 2, y); on(c, k.crop((186, 0, 200, 20)).resize((14, 13), 0), 16, y)
E['widgets'] = c

E['blocking'] = on(new(), shield((56, 224, 106, 255)), 8, 1)
E['eating'] = item('golden_apple', (255, 48, 48)); ImageDraw.Draw(E['eating']).ellipse((21, 6, 33, 18), fill=(0, 0, 0, 0))
c = item('splash_potion'); E['potions'] = on(big(tint(P('potions', 'item/pvp_fill_splash_potion'), (248, 36, 35))), c)
c = land((105, 170, 240, 255), (70, 135, 60, 255), (95, 165, 70, 255)); d = ImageDraw.Draw(c); d.ellipse((3, 3, 28, 28), outline=(230, 170, 70, 255), width=2); d.line((15, 12, 15, 19), fill='white'); d.line((12, 15, 19, 15), fill='white'); E['spyglass'] = c
l = big(frame0(V('block/lava_still'))); l.putalpha(110); E['clearlava'] = on(big(V('block/diamond_block')), l)
E['leaves'] = big(tint(P('leaves', 'block/oak_leaves'), (119, 200, 60)))
c = new((105, 170, 240, 255)); ImageDraw.Draw(c).rectangle((0, 27, 31, 31), fill=(80, 140, 55, 255)); E['lowgrass'] = on(c, big(tint(P('lowgrass', 'block/short_grass'), (145, 215, 89))).crop((0, 20, 32, 32)), 0, 16)
E['glass'] = big(P('glass', 'block/glass'))
E['holes'] = big(P('holes', 'block/obsidian'))
E['tnt'] = big(P('tnt', 'block/tnt_side'))

E['foebow'] = item('bow_pulling_2', (255, 70, 70))
E['totemhand'] = big(tint(P('totemhand', 'item/pvp_bright_totem_of_undying'), (80, 255, 120)))
E['pearlthrow'] = big(tint(P('pearlthrow', 'item/pvp_bright_ender_pearl'), (255, 90, 240)))
c = new(); on(c, V('item/totem_of_undying').resize((12, 12), 0), 0, 19); E['loot'] = on(c, V('item/totem_of_undying').resize((22, 22), 0), 10, 5)
E['rocket'] = on(item('firework_rocket'), big(P('rocket', 'item/pvp_rocket_3')))
c = new((105, 170, 240, 255)); d = ImageDraw.Draw(c); d.rectangle((3, 12, 28, 18), fill='white'); d.rectangle((9, 7, 21, 12), fill='white'); E['clouds'] = no(c)
t = P('trapchest', 'entity/chest/trapped'); c = new(); on(c, big(t.crop((14, 33, 28, 43)).transpose(1), 28), 2, 11); on(c, big(t.crop((14, 14, 28, 19)).transpose(1), 28), 2, 2); d = ImageDraw.Draw(c); d.rectangle((14, 9, 17, 16), fill=(210, 210, 215, 255)); E['trapchest'] = c
E['infested'] = big(P('infested', 'block/pvp_infested_stone'))
E['seagrass'] = on(new((45, 100, 215, 255)), big(frame0(P('seagrass', 'block/seagrass'))))
c = big(V('block/stone')); E['breaking'] = on(c, big(P('breaking', 'block/destroy_stage_8')))

c = new((24, 44, 52, 255)); d = ImageDraw.Draw(c)
for r0, a0 in ((5, 255), (10, 190), (15, 120)): d.arc((16 - r0, 16 - r0, 15 + r0, 15 + r0), 300, 60, fill=(64, 220, 255, a0), width=2); d.arc((16 - r0, 16 - r0, 15 + r0, 15 + r0), 120, 240, fill=(64, 220, 255, a0), width=2)
E['hitsound'] = on(c, V('item/netherite_sword'), 8, 8)
E['books'] = P('books', 'item/pvp_book_sharpness_5')
E['effects'] = on(new(), P('effects', 'mob_effect/speed'), 0, 0); on(E['effects'], P('effects', 'mob_effect/poison'), 14, 14)
E['elytrabright'] = item('elytra', (255, 150, 60))
E['ping'] = on(new(), big(P('ping', 'gui/sprites/icon/ping_5'), 30), 1, 4)
E['thinweb'] = big(P('thinweb', 'block/cobweb'))
c = land((105, 170, 240, 255), (70, 135, 60, 255), (95, 165, 70, 255)); d = ImageDraw.Draw(c); d.rectangle((2, 5, 29, 7), fill=(60, 10, 20, 255)); d.rectangle((2, 5, 20, 7), fill=(240, 50, 70, 255)); E['bossbar'] = c
E['smallxp'] = on(new(), big(tint(V('entity/experience_orb').crop((0, 0, 16, 16)), (150, 255, 40)), 16), 8, 8)
E['steps'] = big(frame0(P('steps', 'block/ice')).convert('RGBA'))

E['foespear'] = item('netherite_spear', RED)
c = new((24, 44, 52, 255)); d = ImageDraw.Draw(c); d.polygon([(16, 3), (26, 22), (5, 22)], fill=(255, 70, 70, 255)); d.rectangle((5, 23, 26, 26), fill=(150, 30, 30, 255)); d.rectangle((15, 9, 16, 15), fill='white'); d.rectangle((15, 18, 16, 19), fill='white'); E['alarms'] = c
c = new((95, 151, 67, 255)); d = ImageDraw.Draw(c)
for x, y, r in ((9, 9, 5), (22, 14, 6), (11, 24, 4)): d.ellipse((x - r, y - r, x + r, y + r), fill=(60, 150, 255, 255), outline=(20, 60, 130, 255))
E['swirls'] = c
c = new((95, 151, 67, 255)); f = V('entity/player/wide/steve').crop((8, 8, 16, 16)); ImageDraw.Draw(c).rectangle((3, 3, 28, 28), fill='white'); E['glow'] = on(c, big(f, 18), 7, 7)
c = land((105, 170, 240, 255), (70, 135, 60, 255), (95, 165, 70, 255)); d = ImageDraw.Draw(c); d.rectangle((1, 14, 30, 18), fill=(20, 30, 30, 255)); d.polygon([(10, 10), (22, 10), (16, 22)], fill=(64, 220, 255, 255), outline=(10, 30, 40, 255)); E['locator'] = c
c = land((105, 170, 240, 255), (70, 135, 60, 255), (95, 165, 70, 255)); d = ImageDraw.Draw(c); d.rectangle((8, 5, 31, 27), fill=(60, 90, 110, 255))
for y, w in ((8, 18), (13, 9), (18, 12), (23, 7)): d.rectangle((11, y, 11 + w, y + 1), fill='white')
E['scoreboard'] = c
E['fireworks'] = no(item('firework_rocket'))
E['calm'] = big(tint(P('calm', 'block/grass_block_top'), (145, 189, 89)))
E['grid'] = big(tint(Image.open(io.BytesIO(base64.b64decode(json.loads((D / 'data/grid.json').read_text())['@plain-dark/textures/block/grass_block_top.png'][4:]))).convert('RGBA'), (145, 189, 89)))
E['redstone'] = big(P('redstone', 'block/dispenser_front'))
E['climb'] = big(P('climb', 'block/ladder'))
S = lambda part, style, p: Image.open(io.BytesIO(base64.b64decode(json.loads((D / f'data/{part}.json').read_text())[f'@{style}/textures/{p}.png'][4:]))).convert('RGBA')
for k in ('slotnumbers', 'xpbar', 'foodicons', 'armoricons', 'tooltips', 'slotglow'):  # shown with their big picture, this is only a spare
    E[k] = new()
E['foodicons'] = on(new(), big(S('foodicons', 'burger', 'gui/sprites/hud/food_full'), 32)); E['armoricons'] = on(new(), big(S('armoricons', 'shield', 'gui/sprites/hud/armor_full'), 32)); E['tooltips'] = big(S('tooltips', 'gold', 'gui/sprites/tooltip/frame'))

assert set(order) == set(E), set(order) ^ set(E)
sheet = Image.new('RGBA', (32 * len(order), 32))
for i, k in enumerate(order):
    sheet.paste(E[k], (32 * i, 0))
sheet.save(D / 'icons.png', optimize=True)

random.seed(4)
g = Image.new('RGB', (32, 32))
for y in range(32):
    for x in range(0, 32, 4):
        s = random.choice((0, 0, 4, 8, -4))
        for k in range(4):
            g.putpixel((x + k, y), (27 + s, 47 + s, 54 + s))
g.resize((128, 128), 0).save(D / 'ground.png', optimize=True)
