// Combines the chosen parts into one resource pack for Minecraft 1.21.11. No page code in here,
// so tools/check.mjs can run the same code in Node.
import { recolor as paint, tint, glass, stamp, numbers, TINTS } from './png.js';

export const FORMAT = 75; // resource pack format of 1.21.11
const SETUP = 'pvp-setup.json';
const NS = 'assets/minecraft/';
const enc = new TextEncoder();

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const int = hex => parseInt(hex.slice(1), 16);
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

// ---- item definitions ----
const model = (id, tints) => ({ type: 'minecraft:model', model: id, ...(tints && { tints }) });
const range = (property, entries, fallback, more) => ({ type: 'minecraft:range_dispatch', property: 'minecraft:' + property, ...more, entries, fallback });
const EMPTY = { type: 'minecraft:empty' };

// the same definition with its first layer in one color
function tinted(d, hex) {
  const go = x => tinted(x, hex);
  switch (d.type.replace('minecraft:', '')) {
    case 'model': return { ...d, tints: [{ type: 'minecraft:constant', value: int(hex) }, ...(d.tints || []).slice(1)] };
    case 'condition': return { ...d, on_true: go(d.on_true), on_false: go(d.on_false) };
    case 'composite': return { ...d, models: d.models.map(go) };
    case 'select': return { ...d, cases: d.cases.map(c => ({ ...c, model: go(c.model) })), ...(d.fallback && { fallback: go(d.fallback) }) };
    case 'range_dispatch': return { ...d, entries: d.entries.map(c => ({ ...c, model: go(c.model) })), ...(d.fallback && { fallback: go(d.fallback) }) };
    default: return d;
  }
}
const NOT_IN_OTHER_HANDS = ['gui', 'firstperson_lefthand', 'firstperson_righthand', 'ground', 'fixed', 'head', 'on_shelf'];
const contexts = (when, yes, no) => ({ type: 'minecraft:select', property: 'minecraft:display_context', cases: [{ when, model: yes }], fallback: no });

const COOLDOWN = ['ender_pearl', 'wind_charge', 'chorus_fruit'];
const LOWSTACK = ['golden_apple', 'enchanted_golden_apple', 'ender_pearl', 'wind_charge', 'experience_bottle', 'end_crystal', 'arrow',
  'spectral_arrow', 'golden_carrot', 'cooked_beef', 'firework_rocket', 'chorus_fruit', 'cobweb', 'snowball', 'egg'];
const FOOD = ['golden_apple', 'enchanted_golden_apple', 'golden_carrot', 'cooked_beef', 'cooked_porkchop', 'bread', 'apple', 'chorus_fruit'];
const LOOT = ['totem_of_undying', 'enchanted_golden_apple', 'golden_apple', 'end_crystal', 'experience_bottle', 'elytra', 'mace', 'netherite_sword', 'netherite_axe', 'netherite_pickaxe',
  'netherite_helmet', 'netherite_chestplate', 'netherite_leggings', 'netherite_boots', 'netherite_ingot'];
const OTHER_HANDS = ['thirdperson_righthand', 'thirdperson_lefthand'];
const using = (yes, no) => ({ type: 'minecraft:condition', property: 'minecraft:using_item', on_true: yes, on_false: no });
export const COUNT_PVP = [...LOWSTACK, 'tipped_arrow', 'fire_charge', 'obsidian', 'crying_obsidian', 'respawn_anchor', 'glowstone', 'tnt',
  'cooked_porkchop', 'bread', 'apple', 'honey_bottle', 'cobblestone', 'stone', 'dirt', 'sand', 'oak_planks', 'ladder', 'slime_block',
  'gold_ingot', 'iron_ingot', 'diamond', 'emerald', 'netherite_ingot', 'lapis_lazuli', 'rail', 'powered_rail', 'torch', 'bucket', 'scaffolding', 'hay_block', 'end_stone', 'netherrack'];

function shield(on, opt, out) {
  const film = (name, hex) => {
    for (const pose of ['', '_blocking']) {
      out[`models/item/pvp_shield_${name}${pose}.json`] = {
        parent: 'minecraft:item/shield' + pose,
        textures: { film: 'minecraft:item/pvp_shield_film' },
        elements: [[2.02, 'south'], [0.98, 'north']].map(([z, face]) => ({
          from: [-6, -11, z], to: [6, 11, z], faces: { [face]: { uv: [0, 0, 16, 16], texture: '#film', tintindex: 0 } },
        })),
      };
    }
    return pose => model(`minecraft:item/pvp_shield_${name}${pose}`, [{ type: 'minecraft:constant', value: int(hex) }]);
  };
  const low = on.has('shieldlow') && film('low', opt.shieldlow.color);
  const cd = on.has('shieldcd') && film('cooldown', opt.shieldcd.color);
  const block = on.has('blocking') && film('up', opt.blocking.color);
  const layer = pose => {
    let d = block && pose ? contexts(OTHER_HANDS, block(pose), EMPTY) : EMPTY;
    if (low) d = range('damage', [{ threshold: 0.85, model: low(pose) }], d, { normalize: true });
    if (cd) d = range('cooldown', [{ threshold: 0.001, model: cd(pose) }], d);
    return d;
  };
  const real = base => ({ type: 'minecraft:special', base, model: { type: 'minecraft:shield' } });
  return { type: 'minecraft:composite', models: [using(real('minecraft:item/shield_blocking'), real('minecraft:item/shield')), using(layer('_blocking'), layer(''))] };
}

function itemFiles(on, opt, defs, count) {
  const out = {}, items = {};
  const get = k => items[k] ?? defs[k];
  const lowdur = d => range('damage', [{ threshold: 1 - opt.lowdur.at / 100, model: tinted(d, opt.lowdur.color) }], d, { normalize: true });

  if (on.has('gapple')) items.enchanted_golden_apple = tinted(get('enchanted_golden_apple'), opt.gapple.color);
  if (on.has('mace') && !on.has('maceskin')) items.mace = defs['@mace'];
  if (on.has('bow')) {
    const pull = structuredClone(defs.bow);
    pull.on_true.entries.unshift({ threshold: 0.15, model: pull.on_true.fallback });
    pull.on_true.fallback = model('minecraft:item/pvp_bow_nocked');
    items.bow = pull;
  }
  if (on.has('lowdur')) for (const k of defs['@durability']) if (k !== 'shield') items[k] = lowdur(get(k));
  if (on.has('rocket')) items.firework_rocket = {
    type: 'minecraft:select', property: 'minecraft:component', component: 'minecraft:fireworks', fallback: get('firework_rocket'),
    cases: [1, 2, 3].map(n => ({ when: { flight_duration: n }, model: model('minecraft:item/pvp_rocket_' + n) })),
  };
  const plain = {};
  for (const k of new Set([...LOWSTACK, ...COOLDOWN])) plain[k] = get(k);
  if (on.has('lowstack')) for (const k of LOWSTACK) {
    const d = get(k);
    items[k] = contexts(['gui'], range('count', [
      { threshold: 0, model: tinted(d, opt.lowstack.color) }, { threshold: opt.lowstack.at + 1, model: d },
    ], d, { normalize: false }), d);
  }
  if (on.has('cooldown')) for (const k of COOLDOWN) {
    items[k] = range('cooldown', [{ threshold: 0.001, model: tinted(plain[k], opt.cooldown.color) }], get(k));
  }
  if (on.has('count')) {
    const table = count['@items'], groups = count['@groups'], shapes = new Set();
    for (const k of opt.count.set === 'all' ? Object.keys(table) : COUNT_PVP) {
      const r = table[k];
      if (!r) continue;
      const base = 'minecraft:count/base/' + k;
      out[`models/count/base/${k}.json`] = { parent: r.m, display: groups.display };
      const tints = k === 'enchanted_golden_apple' && on.has('gapple') ? plain[k].tints : r.tints;
      const at = f => Array.from({ length: r.max - 1 }, (_, i) => ({ threshold: i + 2, model: f(i + 2) }));
      let held;
      if (r.g) {
        if (!shapes.has(r.g)) {
          shapes.add(r.g);
          const t = JSON.stringify(groups[r.g]);
          for (let n = 2; n <= 64; n++) out[`models/count/${r.g}/${n}.json`] = t.replaceAll('{n}', n);
        }
        held = { type: 'minecraft:composite', models: [model(base, tints), range('count', at(n => model(`minecraft:count/${r.g}/${n}`)), EMPTY, { normalize: false })] };
      } else {
        const t = JSON.stringify({ parent: base, textures: r.tex });
        for (let n = 2; n <= r.max; n++) out[`models/count/item/${k}/${n}.json`] = t.replaceAll('{n}', n);
        held = range('count', at(n => model(`minecraft:count/item/${k}/${n}`, tints)), model(base, tints), { normalize: false });
      }
      if (on.has('eating') && FOOD.includes(k)) held = using(tinted(held, opt.eating.color), held);
      items[k] = contexts(NOT_IN_OTHER_HANDS, get(k) ?? model(r.m, r.tints), held);
    }
  }
  else if (on.has('eating')) for (const k of FOOD) items[k] = contexts(OTHER_HANDS, using(tinted(plain[k] ?? get(k), opt.eating.color), plain[k] ?? get(k)), get(k));
  if (on.has('foebow')) {
    const hot = d => tinted(d, opt.foebow.color), loaded = structuredClone(get('crossbow')), d = get('crossbow');
    items.bow = contexts(OTHER_HANDS, using(hot(get('bow')), get('bow')), get('bow'));
    items.crossbow = contexts(OTHER_HANDS, { type: 'minecraft:select', property: 'minecraft:charge_type', cases: [{ when: ['arrow', 'rocket'], model: hot(loaded) }], fallback: using(hot(loaded), d) }, d);
  }
  if (on.has('foespear')) for (const k in defs) if (k.endsWith('_spear')) items[k] = contexts(OTHER_HANDS, using(tinted(get(k), opt.foespear.color), get(k)), get(k));
  if (on.has('totemhand')) items.totem_of_undying = contexts(OTHER_HANDS, model('minecraft:item/pvp_bright_totem_of_undying', [{ type: 'minecraft:constant', value: int(opt.totemhand.color) }]), get('totem_of_undying'));
  if (on.has('pearlthrow')) items.ender_pearl = contexts(['ground'], model('minecraft:item/pvp_bright_ender_pearl', [{ type: 'minecraft:constant', value: int(opt.pearlthrow.color) }]), get('ender_pearl'));
  if (on.has('loot')) for (const k of LOOT) {
    const tint = k === 'enchanted_golden_apple' && on.has('gapple') && [{ type: 'minecraft:constant', value: int(opt.gapple.color) }];
    items[k] = contexts(['ground'], model('minecraft:item/pvp_loot_' + k, tint || undefined), get(k));
  }
  if (SHIELD.some(x => on.has(x))) items.shield = shield(on, opt, out);
  for (const [k, d] of Object.entries(items)) out[`items/${k}.json`] = { ...defs['@more'][k], model: d };
  return out;
}

export const CROSS = {
  square: (x, y) => Math.max(Math.abs(x - 7), Math.abs(y - 7)) === 4 || (x === 7 && y === 7),
  corners: (x, y) => { const a = Math.abs(x - 7), b = Math.abs(y - 7); return Math.max(a, b) === 4 && Math.min(a, b) >= 3 || (a === 0 && b === 0); },
  diamond: (x, y) => Math.abs(x - 7) + Math.abs(y - 7) === 4 || (x === 7 && y === 7),
  arrow: (x, y) => y >= 7 && y <= 10 && Math.abs(x - 7) === y - 7,
  tee: (x, y) => (y === 7 && Math.abs(x - 7) >= 2 && Math.abs(x - 7) <= 4) || (x === 7 && y >= 9 && y <= 11) || (x === 7 && y === 7),
  long: (x, y) => (x === 7 || y === 7) && Math.abs(x - 7) + Math.abs(y - 7) >= 3,
  heart: (x, y) => ['.#.#.', '#####', '#####', '.###.', '..#..'][y - 5]?.[x - 5] === '#',
  gap: (x, y) => (x === 7 || y === 7) && Math.abs(x - 7) + Math.abs(y - 7) >= 2 && Math.abs(x - 7) + Math.abs(y - 7) <= 4,
  plus: (x, y) => (x === 7 || y === 7) && Math.abs(x - 7) + Math.abs(y - 7) <= 2,
  dot: (x, y) => x === 7 && y === 7,
  circle: (x, y) => { const r = Math.hypot(x - 7, y - 7); return (r > 3.4 && r < 4.5) || r === 0; },
  x: (x, y) => Math.abs(x - 7) === Math.abs(y - 7) && x !== 7 && Math.abs(x - 7) <= 3,
};

const SHIELD = ['shieldcd', 'shieldlow', 'blocking'];
const ACCENT = ['hotbar', 'containers', 'widgets', 'title'], SOUNDS = ['hitsound', 'alarms'];
export const RECOLOR = ['slash', 'boom', 'hearts', 'firecolor', 'swordskin', 'neonarmor', 'neonchest', 'elytrabright', 'lavacolor', 'portalcolor', 'climb', 'armoricons', 'xpbar', 'slotglow', 'elytraskin', 'maceskin', 'axeskin', 'crystalskin']; // drawn in cyan, moved to the part's own color
export const FX = { galaxy: 0, lava: 1, rgb: 2, lightning: 3, ice: 4, matrix: 5, plasma: 6, gold: 7, toxic: 8 };
const ESP = { frame: 0, plain: 1, tinted: 2, solid: 3, rainbow: 4, pulse: 5, lines: 6, galaxy: 7, hologram: 8 };
// parts with files for several styles name them @style/path
export const variant = (part, on, opt) => ({ firecolor: on.has('fire') ? 'low' : 'tall', lavacolor: on.has('clearlava') ? 'clear' : 'plain', portalcolor: on.has('portal') ? 'clear' : 'plain', espshots: on.has('arrows') ? 'neon' : 'plain', grid: `${on.has('calm') ? 'calm' : 'plain'}-${opt.grid?.style}` })[part] ?? opt[part]?.style;
/** What a picture of this part looks like in the chosen colors and style. */
export async function finish(part, path, raw, on, opt, accent) {
  if (!path.endsWith('.png')) return raw;
  const hex = RECOLOR.includes(part) ? opt[part].color : ACCENT.includes(part) ? accent : null;
  if (part === 'darkgui') raw = await tint(raw, opt.darkgui.style);
  if (part === 'containers' || part === 'widgets') raw = await glass(raw, opt[part].style, accent);
  return hex && hex !== '#40dcff' ? paint(raw, hex) : raw;
}
/** Files of a part from another one: the opaque styles of "Inventories" are the dark interface in a color. */
export const borrowed = (part, opt) => part === 'containers' && ['slate', ...TINTS].includes(opt.containers.style);
export const isPanel = path => /gui\/(container\/|recipe_book|sprites\/(container|recipe_book)\/)/.test(path);
// later parts win where two change the same file, so looks come after fight parts
export const FILES = ['crits', 'attack', 'bow', 'arrows', 'crystals', 'mace', 'wither', 'sounds', 'fire', 'smallshield', 'smalltotem', 'smallitems',
  'crumbs', 'overlays', 'explosions', 'particles', 'blockparticles', 'glint', 'hook', 'shadow', 'weather', 'nofog', 'fullbright', 'hitflash',
  'traps', 'anchor', 'hazards', 'ores', 'water', 'portal', 'beams', 'hotbar', 'containers', 'widgets', 'panorama', 'loading', 'title',
  'calm', 'grid', 'redstone', 'climb', 'swirls', 'fireworks', 'glow', 'locator', 'scoreboard', 'tooltips', 'slotglow', 'foodicons', 'armoricons', 'xpbar', 'slotnumbers',
  'clearlava', 'lavacolor', 'portalcolor', 'thinweb', 'steps', 'effects', 'bossbar', 'ping', 'smallxp', 'books', 'season', 'rainstyle', 'paintings', 'smallcaps', 'neonchest', 'leaves', 'lowgrass', 'glass', 'spyglass', 'darkblocks', 'holes', 'tnt', 'potions',
  'totemhand', 'pearlthrow', 'loot', 'rocket', 'trapchest', 'infested', 'clouds', 'seagrass', 'breaking',
  'sky', 'darkgui', 'rgb', 'hearts', 'firecolor', 'blacknetherite', 'weaponfx', 'swordskin', 'totemskin', 'pearlskin', 'armorfx', 'shieldfx', 'glintcolor', 'slash', 'boom', 'critstyle', 'confetti', 'shiny', 'orbs', 'moonskin', 'outline', 'whitecrystal', 'crystalskin', 'maceskin', 'axeskin', 'gappleskin', 'living', 'deathfx', 'endportal', 'endsky',
  'espplayers', 'esptame', 'mobwalls', 'espcrystals', 'espitems', 'espshots', 'espcarts', 'espnames', 'espparticles', 'espmining', 'xray', 'hitsound', 'alarms'];
const LATE = ['elytrabright', 'elytraskin', 'blacknetherite', 'neonarmor']; // these carry the marks of armorfx and espplayers themselves
const NEED_DEFS = ['shieldcd', 'shieldlow', 'count', 'lowstack', 'lowdur', 'cooldown', 'gapple', 'mace', 'bow', 'blocking', 'eating', 'foebow', 'foespear', 'totemhand', 'pearlthrow', 'loot', 'rocket'];

/**
 * ids: chosen part ids. opt: {partId: {color, at, ...}}. env: {load(name) -> data/<name>.json,
 * png(w, h, (x, y) -> [r,g,b,a]) -> bytes}. info: {name, accent, base, icon}.
 * base is a Map of files from the player's own pack; the chosen parts go on top of it.
 * Returns a Map: path -> Uint8Array.
 */
export async function build(ids, opt, env, info) {
  const on = new Set(ids), pack = new Map(info.base || []);
  const put = (path, v) => pack.set(NS + path, v instanceof Uint8Array ? v : enc.encode(typeof v === 'string' ? v : JSON.stringify(v)));
  const accent = info.accent || '#40dcff', recolor = accent !== '#40dcff';
  const need = [...FILES.filter(f => on.has(f) && !LATE.includes(f)), ...LATE.filter(f => on.has(f))], esp = ['espplayers', 'espcrystals', 'espshots', 'espcarts', 'esptame'].some(f => on.has(f));
  const data = Object.fromEntries(await Promise.all(need.map(async f => [f, await env.load(f)])));

  const patches = [];
  const glslColor = hex => rgb(hex).map(c => (c / 255).toFixed(3)).join(', ');
  const add = async (f, path, v) => put(path, v.startsWith('b64:') ? await finish(f, path, unb64(v.slice(4)), on, opt, accent) : v);
  for (const f of need) {
    const style = variant(f, on, opt), files = Object.entries(data[f]);
    for (const [path, v] of files) {
      if (path === '@patch') patches.push(...v.map(([file, find, text]) => [file, find, text.replaceAll('@MODE@', FX[opt[f].style] ?? { rainbow: 0, void: 1, color: 2 }[opt[f].style])
        .replaceAll('@RAINBOW@', String(opt[f].style === 'rainbow')).replaceAll('@COLOR@', opt[f].color ? glslColor(opt[f].color) : '').replaceAll('@STRENGTH@', (opt[f].at / 100).toFixed(2))]));
      if (path[0] === '@' || (f === 'panorama' && opt.panorama.style !== 'edge')) continue;
      if (f === 'darkgui' && on.has('hotbar') && path.includes('/hotbar')) continue; // the chosen hotbar stays
      let text = v;
      if (recolor && (f === 'panorama' || f === 'loading')) text = text.replaceAll('vec3(0.251, 0.863, 1.0)', `vec3(${glslColor(accent)})`);
      if (f === 'nofog' && opt.nofog.keep === 'none') text = text.replace('if (fogColor.r + fogColor.g + fogColor.b > 0.02) {', '{');
      await add(f, path, text);
    }
    for (const [path, v] of files) if (style && path.startsWith(`@${style}/`)) await add(f, path.slice(style.length + 2), v);
  }
  if (on.has('containers') && borrowed('containers', opt) && !on.has('darkgui')) for (const [path, v] of Object.entries(await env.load('darkgui'))) if (isPanel(path)) put(path, v.startsWith('b64:') ? await tint(unb64(v.slice(4)), opt.containers.style) : v);
  if (on.has('xray') && opt.xray.what === 'build') for (const [path, v] of Object.entries(data.xray)) if (path.startsWith('@build/')) put(path.slice(7), v);
  if (on.has('lavacolor') && on.has('clearlava')) for (const p of patches) p[2] = p[2].replace(' && color.r > color.b * 2.0 && color.r > color.g * 1.15', '');
  if (SOUNDS.some(f => on.has(f))) put('sounds.json', Object.assign({}, ...['sounds', ...SOUNDS].filter(f => on.has(f)).map(f => JSON.parse(data[f]['@events'] ?? data[f]['sounds.json']))));
  if (on.has('slotnumbers')) put('textures/gui/sprites/hud/hotbar.png', await numbers(pack.get(NS + 'textures/gui/sprites/hud/hotbar.png') ?? unb64(data.slotnumbers['@base'].slice(4))));
  if (on.has('endsky')) put('shaders/core/position_tex_color.fsh', data.endsky['@fsh'] + data.endsky['@common'] + data.endsky['@' + opt.endsky.style] + data.endsky['@end']);
  if (on.has('sky')) {
    const s = data.sky;
    put('shaders/core/sky.fsh', s['@head'] + s['@common'] + s['@' + opt.sky.style] + s['@main'].replace('@NIGHT@', String(opt.sky.when === 'night')));
  }
  if (on.has('panorama') && opt.panorama.style !== 'edge') {
    const s = await env.load('menus');
    put('shaders/core/panorama.fsh', s['@head'] + s['@common'] + s['@' + opt.panorama.style] + s['@main']);
    put('shaders/core/panorama.vsh', s['@vsh']);
  }
  if (on.has('firecolor') && on.has('fire')) for (const n of [0, 1]) put(`textures/block/fire_${n}.png.mcmeta`, data.firecolor['@lowmeta']);
  if (on.has('espcrystals')) put('textures/entity/end_crystal/end_crystal.png', on.has('crystalskin') ? await stamp(pack.get(NS + 'textures/entity/end_crystal/end_crystal.png'), [17, 99, 204, 2]) : unb64(data.espcrystals[on.has('whitecrystal') ? '@white' : on.has('crystals') ? '@bright' : '@plain'].slice(4)));
  if (esp) patches.push(...(await env.load('esp'))['@patch'].map(([file, find, text]) => [file, find, text.replace('@PLAYERS@', String(on.has('espplayers'))).replace('@CRYSTALS@', String(on.has('espcrystals'))).replace('@SHOTS@', String(on.has('espshots'))).replace('@CARTS@', String(on.has('espcarts'))).replace('@TAME@', String(on.has('esptame'))).replace('@TCOLOR@', glslColor(opt.esptame.color))
    .replace('@PCOLOR@', glslColor(opt.espplayers.color)).replace('@CCOLOR@', glslColor(opt.espcrystals.color)).replace('@SCOLOR@', glslColor(opt.espshots.color)).replace('@BCOLOR@', glslColor(opt.espcarts.color))
    .replace('@PSTYLE@', ESP[opt.espplayers.style]).replace('@CSTYLE@', ESP[opt.espcrystals.style])]));
  if (patches.length) {
    const base = await env.load('shaders'), files = {};
    for (const [file, find, text] of patches) {
      const now = files[file] ??= base[file];
      if (now.includes(text)) continue; // two parts with the same change
      if (!now.includes(find)) throw new Error(`Two parts change ${file} in ways that do not fit together.`);
      files[file] = now.replace(find, () => text);
    }
    for (const [file, text] of Object.entries(files)) put(file, text);
  }
  if (NEED_DEFS.some(x => on.has(x))) {
    const [defs, count] = await Promise.all([env.load('defs'), on.has('count') ? env.load('count') : null]);
    for (const [p, v] of Object.entries(itemFiles(on, opt, defs, count))) put(p, v);
    if (count) for (const [p, v] of Object.entries(count)) if (!p.startsWith('@')) put(p, unb64(v.slice(4)));
  }
  if (SHIELD.some(x => on.has(x))) put('textures/item/pvp_shield_film.png', await env.png(16, 16, () => [255, 255, 255, 255]));
  if (on.has('crosshair')) put('textures/gui/sprites/hud/crosshair.png', await env.png(15, 15, (x, y) => CROSS[opt.crosshair.shape](x, y) ? [255, 255, 255, 255] : [0, 0, 0, 0]));
  if (info.icon) pack.set('pack.png', info.icon);
  if (info.setup) pack.set(SETUP, enc.encode(info.setup)); // lets the site open this pack again for changes
  pack.set('pack.mcmeta', enc.encode(JSON.stringify({ pack: { description: info.name, pack_format: FORMAT, min_format: FORMAT, max_format: FORMAT } }, null, 2)));
  return pack;
}

// ---- zip ----
const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n; });
const crc32 = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

export async function zip(files, progress = () => {}) {
  const chunks = [], dir = [];
  let at = 0, n = 0;
  for (const [path, raw] of files) {
    const name = enc.encode(path);
    let body = raw, method = 0;
    if (raw.length > 400) {
      const small = await pipe(raw, new CompressionStream('deflate-raw'));
      if (small.length < raw.length) { body = small; method = 8; }
    }
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(8, method, true);
    h.setUint16(12, 0x5C21, true); h.setUint32(14, crc32(raw), true); h.setUint32(18, body.length, true); h.setUint32(22, raw.length, true); h.setUint16(26, name.length, true);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true);
    new Uint8Array(c.buffer).set(new Uint8Array(h.buffer, 4, 26), 6);
    c.setUint32(42, at, true);
    chunks.push(new Uint8Array(h.buffer), name, body);
    dir.push(new Uint8Array(c.buffer), name);
    at += 30 + name.length + body.length;
    if (++n % 500 === 0) { progress(n / files.size); await new Promise(r => setTimeout(r)); }
  }
  const size = dir.reduce((s, b) => s + b.length, 0), e = new DataView(new ArrayBuffer(22));
  if (n > 65535) throw new Error('Too many files for one pack.');
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, n, true); e.setUint16(10, n, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
  return new Blob([...chunks, ...dir, new Uint8Array(e.buffer)], { type: 'application/zip' });
}

/** Reads a pack. Returns {setup} for one made here, else {files, dropped}: old shaders are left out because they stop 1.21.11 from loading a pack. */
export async function unzip(buffer) {
  const v = new DataView(buffer), u = new Uint8Array(buffer);
  let e = buffer.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('That file is not a zip.');
  const list = [];
  for (let i = 0, p = v.getUint32(e + 16, true), n = v.getUint16(e + 10, true); i < n; i++) {
    const nl = v.getUint16(p + 28, true), name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl));
    list.push({ name, method: v.getUint16(p + 10, true), size: v.getUint32(p + 20, true), at: v.getUint32(p + 42, true) });
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  const meta = list.filter(f => /(^|\/)pack\.mcmeta$/.test(f.name)).sort((a, b) => a.name.length - b.name.length)[0];
  if (!meta) throw new Error('No pack.mcmeta in that zip, so it is not a resource pack.');
  const read = async f => {
    const s = f.at + 30 + v.getUint16(f.at + 26, true) + v.getUint16(f.at + 28, true), b = u.slice(s, s + f.size);
    return f.method === 8 ? pipe(b, new DecompressionStream('deflate-raw')) : b;
  };
  const root = meta.name.slice(0, -'pack.mcmeta'.length);
  const saved = list.find(f => f.name === root + SETUP);
  if (saved) return { setup: new TextDecoder().decode(await read(saved)) };
  let made = {};
  try { made = JSON.parse(new TextDecoder().decode(await read(meta))).pack || {}; } catch { /* handled as an old pack */ }
  const major = x => Array.isArray(x) ? x[0] : x;
  const current = major(made.min_format) <= FORMAT && major(made.max_format) >= FORMAT;
  const files = new Map();
  let dropped = 0;
  for (const f of list) {
    const p = f.name.slice(root.length);
    if (!f.name.startsWith(root) || !p.startsWith('assets/') || p.endsWith('/') || p.split('/').includes('..')) continue;
    if (!current && p.includes('/shaders/')) { dropped++; continue; }
    files.set(p, await read(f));
  }
  if (!files.size) throw new Error('That pack has no assets folder.');
  return { files, dropped };
}
