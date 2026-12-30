"""Vanilla sprites for the 3D preview on the page.  build_preview.py MINECRAFT_1.21.11.jar"""
import base64, io, json, sys, zipfile
from PIL import Image

JAR, A = zipfile.ZipFile(sys.argv[1]), 'assets/minecraft/'
GROUPS = {
    'item/': 'golden_apple ender_pearl netherite_sword netherite_axe mace experience_bottle cooked_beef bow_pulling_2 totem_of_undying '
             'wind_charge splash_potion potion_overlay spyglass firework_rocket',
    'block/': 'diamond_ore gold_ore iron_ore emerald_ore redstone_ore stone cobweb obsidian bedrock dirt grass_block_top grass_block_side respawn_anchor_side3 '
              'respawn_anchor_top respawn_anchor_bottom oak_leaves oak_log oak_log_top short_grass glass red_stained_glass tnt_side tnt_top '
              'tnt_bottom powder_snow sweet_berry_bush_stage3 lava_still water_still nether_portal fire_1 diamond_block gold_block emerald_block netherite_block beacon stone_bricks seagrass destroy_stage_8',
    'gui/sprites/hud/': 'hotbar hotbar_selection experience_bar_background experience_bar_progress heart/full heart/container heart/withered_full food_full food_empty armor_full armor_empty crosshair '
                        'crosshair_attack_indicator_background crosshair_attack_indicator_progress',
    'gui/container/': 'inventory',
    'gui/sprites/widget/': 'button',
    'gui/sprites/tooltip/': 'background frame',
    'gui/sprites/container/': 'slot_highlight_back slot_highlight_front',
    'gui/title/': 'minecraft edition',
    'entity/': 'player/wide/steve equipment/humanoid/netherite equipment/humanoid_leggings/netherite zombie/zombie creeper/creeper '
               'end_crystal/end_crystal shield_base_nopattern projectiles/arrow beacon_beam chest/trapped chest/normal',
    'misc/': 'shadow enchanted_glint_armor spyglass_scope',
    'particle/': 'critical_hit ' + ' '.join(f'sweep_{i} glitter_{i}' for i in range(8)) + ' ' + ' '.join(f'explosion_{i}' for i in range(0, 16, 2)),
    'environment/celestial/': 'sun',
}
out = {}
for folder, names in GROUPS.items():
    for n in names.split():
        p = f'textures/{folder}{n}.png'
        im = Image.open(io.BytesIO(JAR.read(A + p))).convert('RGBA')
        b = io.BytesIO()
        im.save(b, 'PNG', optimize=True)
        out[p] = 'b64:' + base64.b64encode(b.getvalue()).decode()
for n in ('handheld', 'generated', 'shield', 'shield_blocking', 'bow', 'handheld_mace', 'totem_of_undying'):
    m = json.loads(JAR.read(A + f'models/item/{n}.json'))
    if 'display' in m:
        out[f'models/item/{n}.json'] = json.dumps({'display': m['display']})
out['textures/block/pvp_infested_stone.png'] = out['textures/block/stone.png']  # looks like stone until the part is on
count = json.load(open('docs/data/count.json'))  # how the item counter part holds items
out['models/item/pvp_count.json'] = json.dumps({'display': count['@groups']['display']})
json.dump(out, open('docs/data/preview.json', 'w'))
print(len(out), 'entries')
