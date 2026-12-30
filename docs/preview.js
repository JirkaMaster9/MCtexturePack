// Live 3D preview: a small Minecraft scene that uses the real textures and models of the chosen parts.
import * as T from './lib/three.module.min.js';
import { CROSS, FILES, FX, variant, finish, borrowed, isPanel } from './builder.js';

T.ColorManagement.enabled = false;
const W = 426, H = 240, RAD = Math.PI / 180;
// parts whose files can be seen in the preview
const SEEN = ['crits', 'bow', 'arrows', 'crystals', 'mace', 'wither', 'attack', 'fire', 'smallitems', 'smallshield', 'smalltotem', 'explosions', 'glint',
  'shadow', 'weather', 'spyglass', 'traps', 'anchor', 'hazards', 'ores', 'water', 'portal', 'beams', 'leaves', 'lowgrass', 'glass', 'holes', 'tnt',
  'potions', 'hotbar', 'containers', 'totemhand', 'pearlthrow', 'rocket', 'trapchest', 'infested', 'seagrass', 'breaking',
  'sky', 'blacknetherite', 'weaponfx', 'shieldfx', 'hearts', 'firecolor', 'critstyle', 'slash', 'boom', 'confetti', 'rgb', 'shiny', 'orbs', 'whitecrystal', 'darkblocks', 'darkgui', 'title', 'widgets', 'panorama',
  'swordskin', 'totemskin', 'pearlskin', 'neonarmor', 'neonchest', 'lavacolor', 'portalcolor', 'thinweb', 'effects', 'bossbar', 'rainstyle', 'season',
  'calm', 'grid', 'maceskin', 'axeskin', 'gappleskin', 'crystalskin', 'living', 'foodicons', 'armoricons', 'xpbar', 'tooltips', 'slotglow']
  .sort((a, b) => FILES.indexOf(b) - FILES.indexOf(a)); // the last file wins, like in the pack
const PLAIN = new Set(['block/stone', 'block/dirt', 'block/grass_block_top', 'block/grass_block_side', 'block/pvp_infested_stone', 'block/short_grass']);

const ARENA = { at: [0, 1.15, 0], r: 3.6, yaw: 12, pitch: 5 }, BLOCKS = { at: [40.5, .4, -1], r: 7.6, yaw: 0, pitch: 24 };
const VIEWS = {
  fight: { ...ARENA, held: 'ender_pearl', n: 14, armor: true, hurt: true, boom: true, life: 9, charge: 11 },
  hit: { ...ARENA, held: 'ender_pearl', n: 14, hurt: true, life: 9, charge: 11 },
  blocking: { ...ARENA, held: 'netherite_axe', armor: true, block: true, life: 8 },
  eating: { ...ARENA, held: 'golden_apple', n: 12, armor: true, eat: true, life: 8 },
  shield: { ...ARENA, held: 'netherite_axe', armor: true, life: 6, few: true, cooldown: true },
  low: { ...ARENA, held: 'mace', armor: true, life: 2, few: true, low: true, fire: true },
  blocks: { ...BLOCKS, life: 10, bare: true },
  night: { ...ARENA, held: 'ender_pearl', n: 14, armor: true, life: 9, night: true, yaw: -28, pitch: 10, r: 5 },
  walls: { ...ARENA, held: 'ender_pearl', n: 14, armor: true, life: 9, at: [-3.6, 1.1, -4], r: 6, yaw: 6, pitch: 9 },
  ...Object.fromEntries(Object.entries({
    ore: [40.5, 1.5, -4, 4.4, 0, 8], infested: [43.5, 1.5, -4, 2.8, -12, 10], crack: [41.5, 1.5, -4, 2.6, 10, 8], web: [41.5, .5, -1.5, 2.7, 10, 18], anchor: [39.5, .5, -1.5, 2.3, 22, 22],
    safe: [37, .5, -1.5, 2.8, 14, 24], tnt: [38.5, .5, -1.5, 2.3, 20, 20], glass: [44, .5, -1.5, 2.8, -10, 14], chest: [45.5, .4, -1.5, 2.3, -22, 22], chests: [46.4, .5, -1.2, 2.5, 8, 24], lava: [37.5, -1, 1.5, 4, 0, 48], water: [43.5, -1, 1.5, 4, 0, 48],
    grass: [40.5, .3, 4.5, 3, 0, 14], leaves: [47.5, 2.6, -3.5, 5, -12, 5], portal: [33, 2.3, -4.5, 4.6, 12, 4], beam: [41.5, 4, -8.5, 7.5, 0, 3], shiny: [34, .9, -.2, 3.2, 24, 18], aim: [40.5, .5, -1.5, 2.6, 24, 24],
  }).map(([k, [x, y, z, r, yaw, pitch]]) => [k, { at: [x, y, z], r, yaw, pitch, life: 10, bare: true }])),
  crystal: { ...ARENA, at: [3.5, 1.7, -3.5], r: 3.4, yaw: 14, pitch: 6, held: 'netherite_sword', armor: true, life: 9 },
  pop: { ...ARENA, held: 'netherite_sword', armor: true, life: 9, pop: true },
  fog: { ...BLOCKS, life: 9, fog: true, bare: true },
  scope: { ...ARENA, held: 'ender_pearl', n: 14, armor: true, life: 9, scope: true },
  totem: { ...ARENA, held: 'netherite_sword', armor: true, life: 3, hand: 'totem_of_undying' },
  bow: { ...ARENA, held: 'netherite_sword', armor: true, life: 9, hand: 'bow' },
  mace: { ...ARENA, held: 'mace', armor: true, life: 9, hand: 'mace' },
  arrows: { ...ARENA, held: 'netherite_sword', armor: true, life: 9, arrows: true },
  wither: { ...ARENA, held: 'netherite_sword', armor: true, life: 7, withered: true },
  foetotem: { ...ARENA, held: 'netherite_sword', armor: true, life: 9, off: 'totem_of_undying' },
  foebow: { ...ARENA, held: 'bow', armor: true, life: 9, aim: true },
  skins: { ...ARENA, held: 'netherite_sword', armor: true, life: 9, r: 3, yaw: 30, off: 'totem_of_undying', pearl: true },
  pearl: { ...ARENA, held: 'netherite_sword', armor: true, life: 9, pearl: true },
  loot: { ...ARENA, held: 'netherite_sword', armor: true, life: 9, loot: true, pitch: 14 },
  rocket: { ...ARENA, held: 'mace', armor: true, life: 9, hand: 'firework_rocket' },
  gear: { ...ARENA, held: 'netherite_sword', armor: true, life: 9, r: 2.7, yaw: 24 },
  look: { ...ARENA, at: [0, 2.7, 0], r: 4.6, pitch: -9, yaw: -10, held: 'netherite_sword', armor: true, life: 9 },
  axe: { ...ARENA, held: 'netherite_sword', armor: true, life: 9, hand: 'netherite_axe', drop: 'netherite_axe' },
  apple: { ...ARENA, held: 'netherite_sword', armor: true, life: 5, hand: 'golden_apple', drop: 'golden_apple' },
  ground: { ...ARENA, at: [-4.5, .6, -2.6], r: 4.4, yaw: 0, pitch: 32, life: 9 },
  menu: { ...ARENA, menu: true },
  inventory: { ...ARENA, held: 'ender_pearl', n: 14, armor: true, life: 9, inventory: true },
};

let base, fxCode, menus, data = {}, on = new Set(), opt, accent = '#40dcff', view = VIEWS.fight;

// ---- textures ----
const source = path => { for (const p in data) if (data[p][path]) return data[p][path]; return base[path]; };
const images = new Map(), ready = new Map();
const image = src => {
  if (!images.has(src)) images.set(src, new Promise((ok, no) => { const i = new Image(); i.onload = () => { ready.set(src, i); ok(i); }; i.onerror = no; i.src = 'data:image/png;base64,' + src.slice(4); }));
  return images.get(src);
};
const img = path => ready.get(source(`textures/${path}.png`));
const textures = new Map();
function texture(im, frames) {
  if (!textures.has(im)) {
    const t = new T.Texture(im);
    t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false; t.flipY = false;
    t.wrapS = t.wrapT = T.RepeatWrapping; t.needsUpdate = true;
    if (frames && im.height > im.width) { t.userData.n = im.height / im.width; t.repeat.y = 1 / t.userData.n; }
    textures.set(im, t);
  }
  return textures.get(im);
}
const mats = new Map();
/** One material per texture and look. o: color, glow (ignores night), clear (see-through), add, frames, hand, mob */
function mat(path, o = {}) {
  const key = path + JSON.stringify(o);
  if (!mats.has(key)) {
    const m = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, alphaTest: o.clear || o.add ? .01 : .1, transparent: !!(o.clear || o.add), depthWrite: !(o.clear || o.add) });
    if (o.add) m.blending = T.AdditiveBlending;
    if (o.fx) effect(m, o.fx);
    m.userData = { path, o }; if (o.scroll) m.userData.o = { ...o, mat: m };
    mats.set(key, m);
  }
  return mats.get(key);
}

// ---- the same effects as in the game's shaders ----
const clock = { value: 0 }, FXPART = { armor: 'armorfx', item: 'weaponfx', shield: 'shieldfx' }, MARKED = { armor: [0, 2], item: [.98, .9885], shield: [.9725, .9805] };
const modes = { armor: { value: -1 }, item: { value: -1 }, shield: { value: -1 } };
function effect(m, kind) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { fxMode: modes[kind], fxTime: clock });
    sh.fragmentShader = 'uniform int fxMode; uniform float fxTime;\n' + fxCode + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      if (fxMode >= 0 && sampledDiffuseColor.a >= ${MARKED[kind][0].toFixed(4)} && sampledDiffuseColor.a <= ${MARKED[kind][1].toFixed(4)}) { diffuseColor.rgb = pvpFx(fxMode, sampledDiffuseColor.rgb, gl_FragCoord.xy / 700.0, fxTime); diffuseColor.a = 1.0; }`);
  };
  m.customProgramCacheKey = () => kind;
  return m;
}
const plainGlsl = s => s.replace(/#version.*\n/, '').replace(/#moj_import.*\n/g, '');

// ---- shapes ----
const SHADE = { up: 1, down: .5, z: .82, x: .64 };
class Mesher {
  p = []; u = []; c = []; i = [];
  quad(points, uv, shade) {
    const n = this.p.length / 3;
    points.forEach((v, k) => { this.p.push(...v); this.u.push(...uv[k]); this.c.push(shade, shade, shade); });
    this.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  done() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    return g;
  }
}
/** A box as entity models define it: y points down, uv is the corner of the unfolded box. */
function box(material, [u, v], [x, y, z], [w, h, d], grow = 0, tw = 64, th = 64) {
  const m = new Mesher(), x0 = x - grow, y0 = y - grow, z0 = z - grow, x1 = x + w + grow, y1 = y + h + grow, z1 = z + d + grow;
  const uv = (a, b, c, e) => [[a / tw, b / th], [c / tw, b / th], [c / tw, e / th], [a / tw, e / th]];
  m.quad([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], uv(u + d, v + d, u + d + w, v + d + h), SHADE.z);
  m.quad([[x1, y0, z1], [x0, y0, z1], [x0, y1, z1], [x1, y1, z1]], uv(u + 2 * d + w, v + d, u + 2 * d + 2 * w, v + d + h), SHADE.z);
  m.quad([[x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1]], uv(u, v + d, u + d, v + d + h), SHADE.x);
  m.quad([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], uv(u + d + w, v + d, u + 2 * d + w, v + d + h), SHADE.x);
  m.quad([[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0]], uv(u + d, v, u + d + w, v + d), SHADE.up);
  m.quad([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], uv(u + d + w, v + d, u + d + 2 * w, v), SHADE.down);
  return new T.Mesh(m.done(), material);
}
/** An item sprite with thickness, centered, one block wide. */
const solids = new Map();
function extrude(c) {
  if (solids.has(c)) return solids.get(c);
  const n = c.width, px = c.getContext('2d').getImageData(0, 0, n, c.height).data, m = new Mesher(), t = 1 / 32;
  const full = (x, y) => x >= 0 && y >= 0 && x < n && y < c.height && px[(y * n + x) * 4 + 3] > 25;
  for (const z of [t, -t]) m.quad([[-.5, .5, z], [.5, .5, z], [.5, -.5, z], [-.5, -.5, z]], [[0, 0], [1, 0], [1, 1], [0, 1]], z > 0 ? 1 : .9);
  for (let y = 0; y < c.height; y++) for (let x = 0; x < n; x++) {
    if (!full(x, y)) continue;
    const a = x / n - .5, b = (x + 1) / n - .5, e = .5 - y / n, f = .5 - (y + 1) / n, uv = Array(4).fill([(x + .5) / n, (y + .5) / n]);
    if (!full(x - 1, y)) m.quad([[a, e, -t], [a, e, t], [a, f, t], [a, f, -t]], uv, SHADE.x);
    if (!full(x + 1, y)) m.quad([[b, e, t], [b, e, -t], [b, f, -t], [b, f, t]], uv, SHADE.x);
    if (!full(x, y - 1)) m.quad([[a, e, -t], [b, e, -t], [b, e, t], [a, e, t]], uv, 1);
    if (!full(x, y + 1)) m.quad([[a, f, t], [b, f, t], [b, f, -t], [a, f, -t]], uv, .6);
  }
  solids.set(c, m.done());
  return solids.get(c);
}

// ---- items: layers with colors, drawn into one sprite ----
const sprites = new Map();
function sprite(name, tint) {
  let layers = [['item/' + name, tint]];
  if (name === 'enchanted_golden_apple') layers = [['item/golden_apple', tint]];
  if (name === 'splash_potion') layers = [[on.has('potions') ? 'item/pvp_fill_splash_potion' : 'item/potion_overlay', '#f82423'], ['item/splash_potion']];
  if (name === 'mace' && on.has('mace') && !on.has('maceskin')) layers.push(['item/edge_mace_breach_overlay']);
  if (name === 'firework_rocket' && on.has('rocket')) layers.push(['item/pvp_rocket_3']);
  if (name === 'bow') layers = [['item/bow_pulling_2', tint], ...(on.has('bow') ? [['item/pvp_draw_bow_pulling_2']] : [])];
  layers = layers.map(([p, c]) => [img(p), c]).filter(l => l[0]);
  const key = layers.map(([i, c]) => i.src.length + i.src.slice(-60) + (c || '')).join();
  if (!sprites.has(key)) {
    const size = Math.max(...layers.map(l => l[0].width)), out = canvas(size, size), x = out.getContext('2d');
    for (const [i, c] of layers) {
      const t = canvas(size, size), y = t.getContext('2d');
      y.drawImage(i, 0, 0, size, size);
      if (c) { y.globalCompositeOperation = 'multiply'; y.fillStyle = c; y.fillRect(0, 0, size, size); y.globalCompositeOperation = 'destination-in'; y.drawImage(i, 0, 0, size, size); }
      x.drawImage(t, 0, 0);
    }
    sprites.set(key, out);
  }
  return sprites.get(key);
}
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d', { willReadFrequently: true }).imageSmoothingEnabled = false; return c; };

const numbers = new Map();
function numberMesh(n) {
  if (!numbers.has(n)) {
    const c = canvas(64, 40), x = c.getContext('2d');
    x.font = '700 38px "Pixelify Sans",monospace'; x.textAlign = 'center'; x.lineWidth = 9; x.strokeStyle = '#111'; x.fillStyle = '#fff';
    x.strokeText(n, 32, 33); x.fillText(n, 32, 33);
    const m = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, alphaTest: .3 });
    numbers.set(n, m);
  }
  const g = new T.Group();
  for (const s of [1, -1]) { const p = new T.Mesh(new T.PlaneGeometry(.8, .5), numbers.get(n)); p.position.z = s * .045; if (s < 0) p.rotation.y = Math.PI; g.add(p); }
  return g;
}
const itemMat = new Map();
function itemMesh(name, tint, n) {
  const c = sprite(name, tint), g = new T.Group();
  if (!itemMat.has(c)) itemMat.set(c, effect(new T.MeshBasicMaterial({ map: texture(c), vertexColors: true, side: T.DoubleSide, alphaTest: .1 }), 'item'));
  g.add(new T.Mesh(extrude(c), itemMat.get(c)));
  if (n && on.has('count')) g.add(numberMesh(n));
  return g;
}
function shieldMesh(film) {
  const g = new T.Group(), flip = new T.Group(), m = mat('entity/shield_base_nopattern', { hand: 1, fx: 'shield' });
  flip.add(box(m, [0, 0], [-6, -11, -2], [12, 22, 1]), box(m, [26, 0], [-1, -3, -1], [2, 6, 6]));
  flip.scale.set(1, -1, -1);
  g.add(flip);
  if (film) for (const z of [2.03, .97]) { const p = new T.Mesh(new T.PlaneGeometry(12, 22), new T.MeshBasicMaterial({ color: film, side: T.DoubleSide })); p.position.z = z; g.add(p); }
  g.scale.setScalar(1 / 16); g.position.setScalar(-.5);
  const out = new T.Group(); out.add(g);
  return out;
}
const MODEL = { count: 'pvp_count', netherite_sword: 'handheld', netherite_axe: 'handheld', mace: 'handheld_mace', bow: 'bow', shield: 'shield', shield_blocking: 'shield_blocking', totem_of_undying: 'totem_of_undying' };
/** Places an item the way its model says for that hand. */
function posed(mesh, name, context, left) {
  const get = n => { const s = source(`models/item/${n}.json`); return s && JSON.parse(s).display; };
  const all = get(MODEL[name] || 'generated') || {}, gen = get('generated'), key = context + (left ? '_lefthand' : '_righthand');
  const d = all[key] || all[context + '_righthand'] || gen[context + '_righthand'], s = left ? -1 : 1;
  const [r, t, k] = [d.rotation || [0, 0, 0], d.translation || [0, 0, 0], d.scale || [1, 1, 1]];
  const g = new T.Group();
  g.position.set(s * t[0] / 16, t[1] / 16, t[2] / 16);
  g.rotation.set(r[0] * RAD, s * r[1] * RAD, s * r[2] * RAD);
  g.scale.set(...k);
  g.add(mesh);
  return g;
}

// ---- the world ----
const KINDS = {
  stone: 'block/stone', bricks: 'block/stone_bricks', dirt: 'block/dirt', bedrock: 'block/bedrock', obsidian: 'block/obsidian', gem: 'block/diamond_block', snow: 'block/powder_snow',
  diamond: 'block/diamond_ore', gold: 'block/gold_ore', iron: 'block/iron_ore', emerald: 'block/emerald_ore', redstone: 'block/redstone_ore', beacon: 'block/beacon',
  grass: ['block/grass_block_top', 'block/grass_block_side', 'block/dirt'], tnt: ['block/tnt_top', 'block/tnt_side', 'block/tnt_bottom'],
  anchor: ['block/respawn_anchor_top', 'block/respawn_anchor_side3', 'block/respawn_anchor_bottom'], log: ['block/oak_log_top', 'block/oak_log', 'block/oak_log_top'],
  leaves: 'block/oak_leaves', glass: 'block/glass', stained: 'block/red_stained_glass', water: 'block/water_still', lava: 'block/lava_still',
  goldb: 'block/gold_block', emeraldb: 'block/emerald_block', netherb: 'block/netherite_block', infested: 'block/pvp_infested_stone', weed: 'block/seagrass', tuft: 'block/short_grass', cobweb: 'block/cobweb', berries: 'block/sweet_berry_bush_stage3',
};
const LOOK = {
  'block/grass_block_top': { color: '#91bd59' }, 'block/short_grass': { color: '#91bd59' }, 'block/oak_leaves': { color: '#77ab2f' }, 'block/glass': { clear: 1 }, 'block/red_stained_glass': { clear: 1 },
  'block/obsidian': { frames: 1 }, 'block/diamond_block': { frames: 1 }, 'block/gold_block': { frames: 1 }, 'block/emerald_block': { frames: 1 }, 'block/netherite_block': { frames: 1 },
  'block/water_still': { clear: 1, color: '#3f76e4', frames: 1 }, 'block/lava_still': { glow: 1, frames: 1, lava: 1 }, 'block/nether_portal': { clear: 1, glow: 1, frames: 1 }, 'block/respawn_anchor_top': { frames: 1 },
};
const SEASON = { autumn: ['#d68e30', '#de601e'], sakura: ['#96c46e', '#ffa0c8'], winter: ['#d6e8f0', '#c4deec'], summer: ['#60d630', '#34be28'], dead: ['#847a60', '#6e604c'], alien: ['#9646dc', '#3ce6d2'] };
const OPEN = new Set(['leaves', 'glass', 'stained', 'water', 'lava', 'tuft', 'cobweb', 'berries']), CROSSED = new Set(['tuft', 'cobweb', 'berries']);
const blocks = new Map(), put = (k, ...p) => blocks.set(p.join(), k), fill = (k, x, y, z, a, b, c) => { for (let i = x; i <= a; i++) for (let j = y; j <= b; j++) for (let l = z; l <= c; l++) put(k, i, j, l); };

function layout() {
  // place to fight
  fill('grass', -13, -1, -14, 13, -1, 10);
  fill('stone', -7, 0, -4, -2, 2, -4);
  for (const [k, x, y] of [['diamond', -3, 1], ['gold', -5, 2], ['emerald', -6, 0], ['redstone', -2, 2], ['iron', -4, 0]]) put(k, x, y, -4);
  fill('obsidian', 2, -1, -4, 4, -1, -3); put('bedrock', 3, -1, -2); put('obsidian', 3, 0, -4); put('anchor', 5, 0, -3); put('cobweb', 1, 0, -5);
  for (const [x, z] of [[-2, 2], [2, 1], [-4, 0], [4, 2], [-1, -3], [6, 0], [-6, 2], [1, -8], [7, -7], [-9, -2], [-3, 4], [3, 5]]) put('tuft', x, 0, z);
  tree(8, -8); tree(-10, -9);
  // blocks on show
  fill('grass', 28, -1, -14, 53, -1, 10); fill('dirt', 28, -2, -14, 53, -2, 10);
  fill('gem', 36, -3, 0, 38, -3, 2); fill('lava', 36, -2, 0, 38, -1, 2);
  fill('gem', 42, -3, 0, 44, -3, 2); fill('water', 42, -2, 0, 44, -1, 2);
  ['obsidian', 'bedrock', 'tnt', 'anchor', 'snow', 'cobweb', 'berries', 'glass', 'stained'].forEach((k, i) => put(k, 36 + i, 0, -2));
  fill('stone', 36, 0, -5, 44, 1, -5); ['diamond', 'gold', 'iron', 'emerald', 'redstone'].forEach((k, i) => put(k, 36 + i * 2, 1, -5));
  tree(47, -4);
  fill('obsidian', 31, 0, -5, 34, 4, -5); fill('air', 32, 1, -5, 33, 3, -5);
  for (const x of [39, 40, 41]) for (const z of [3, 4, 5]) put('tuft', x, 0, z);
  put('beacon', 41, 0, -9); put('gem', 33, 0, -1); put('goldb', 34, 0, -1); put('emeraldb', 33, 1, -1); put('netherb', 34, 1, -1); put('infested', 43, 1, -5); put('infested', 37, 1, -5);
}
function tree(x, z) { fill('leaves', x - 1, 2, z - 1, x + 1, 3, z + 1); put('leaves', x, 4, z); fill('log', x, 0, z, x, 2, z); }

const DIRS = [
  [[0, 1, 0], 0, 'up', [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]]], [[0, -1, 0], 2, 'down', [[0, 0, 1], [1, 0, 1], [1, 0, 0], [0, 0, 0]]],
  [[0, 0, 1], 1, 'z', [[0, 1, 1], [1, 1, 1], [1, 0, 1], [0, 0, 1]]], [[0, 0, -1], 1, 'z', [[1, 1, 0], [0, 1, 0], [0, 0, 0], [1, 0, 0]]],
  [[1, 0, 0], 1, 'x', [[1, 1, 1], [1, 1, 0], [1, 0, 0], [1, 0, 1]]], [[-1, 0, 0], 1, 'x', [[0, 1, 0], [0, 1, 1], [0, 0, 1], [0, 0, 0]]],
];
const UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
const ores = [], sides = []; // arena, blocks on show
function buildWorld(scene) {
  layout();
  for (const left of [true, false]) half(scene, left);
}
function half(scene, left) {
  const whole = new Map(), toFull = path => { if (!whole.has(path)) whole.set(path, new Mesher()); return whole.get(path); };
  const parts = new Map(), side = new T.Group(), to = path => { if (!parts.has(path)) parts.set(path, new Mesher()); return parts.get(path); };
  for (const [key, k] of blocks) {
    const [x, y, z] = key.split(',').map(Number), t = KINDS[k];
    if (k === 'air' || x < 20 !== left) continue;
    if (CROSSED.has(k)) {
      for (const [a, b] of [[0, 1], [1, 0]]) to(t).quad([[x, y + 1, z + a], [x + 1, y + 1, z + b], [x + 1, y, z + b], [x, y, z + a]], UV, 1);
      continue;
    }
    if (/^(diamond|gold|iron|emerald|redstone)$/.test(k)) for (const [, , shade, corners] of DIRS) toFull(t).quad(corners.map(c => [x + c[0], y + c[1], z + c[2]]), UV, SHADE[shade]);
    const wet = (k === 'water' || k === 'lava') && blocks.get([x, y + 1, z].join()) !== k;
    for (const [d, face, shade, corners] of DIRS) {
      const next = blocks.get([x + d[0], y + d[1], z + d[2]].join());
      if (next && next !== 'air' && (!OPEN.has(next) || (next === k && k !== 'leaves'))) continue;
      to(Array.isArray(t) ? t[face] : t).quad(corners.map(c => [x + c[0], y + (wet && c[1] ? .88 : c[1]), z + c[2]]), UV, SHADE[shade]);
    }
  }
  for (const [path, m] of parts) { const mesh = new T.Mesh(m.done(), mat(path, LOOK[path])); mesh.renderOrder = path === 'block/water_still' ? 2 : 0; side.add(mesh); }
  for (const [path, m] of whole) { const mesh = new T.Mesh(m.done(), mat(path, { glow: 1 })); ores.push(mesh); side.add(mesh); }
  scene.add(side); sides.push(side);
  if (left) return;
  const portal = new Mesher();
  for (const x of [32, 33]) for (const y of [1, 2, 3]) portal.quad([[x, y + 1, -4.5], [x + 1, y + 1, -4.5], [x + 1, y, -4.5], [x, y, -4.5]], UV, 1);
  side.add(new T.Mesh(portal.done(), mat('block/nether_portal', LOOK['block/nether_portal'])));
  const weed = new Mesher();
  for (const [x, z] of [[42, 0], [44, 1], [43, 2]]) for (const [a, b] of [[0, 1], [1, 0]]) weed.quad([[x, -1, z + a], [x + 1, -1, z + b], [x + 1, -2, z + b], [x, -2, z + a]], UV, 1);
  side.add(new T.Mesh(weed.done(), mat('block/seagrass', { frames: 1 })));
  // cracks on one stone, multiplied with the block like in the game
  const crack = new Mesher(); crack.quad([[41, 2, -3.99], [42, 2, -3.99], [42, 1, -3.99], [41, 1, -3.99]], UV, 1);
  const cm = mat('block/destroy_stage_8', { crack: 1 });
  cm.blending = T.CustomBlending; cm.blendSrc = T.DstColorFactor; cm.blendDst = T.SrcColorFactor; cm.transparent = true; cm.depthWrite = false;
  side.add(new T.Mesh(crack.done(), cm));
  const web = new Mesher(); for (const [, , shade, corners] of DIRS) web.quad(corners.map(c => [41 + c[0], c[1], -2 + c[2]]), UV, shade && 1);
  side.add(new T.Mesh(web.done(), mat('block/pvp_cobweb_frame', {})));
  // trapped chest, its texture is stored upside down
  const ch = new T.Group(), wood = mat('entity/chest/trapped', { hand: 1 });
  ch.add(box(wood, [0, 19], [1, 0, 1], [14, 10, 14]), box(wood, [0, 0], [1, 9.01, 1], [14, 5, 14]), box(wood, [0, 0], [7, 7, 15], [2, 4, 1]));
  ch.scale.setScalar(1 / 16); ch.position.set(45, 0, -2); side.add(ch);
  const c3 = new T.Group(), oak = mat('entity/chest/normal', { hand: 1 });
  c3.add(box(oak, [0, 19], [1, 0, 1], [14, 10, 14]), box(oak, [0, 0], [1, 9.01, 1], [14, 5, 14]), box(oak, [0, 0], [7, 7, 15], [2, 4, 1]));
  c3.scale.setScalar(1 / 16); c3.position.set(46.2, 0, -1.6); side.add(c3);
  // the frame around the block you look at
  const frame3 = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1.01, 1.01, 1.01)), new T.LineBasicMaterial({ color: '#000' }));
  frame3.position.set(40.5, .5, -1.5); side.add(frame3); aimed = [frame3];
  for (const g of [.004, -.004, .008]) { const b = frame3.clone(); b.scale.setScalar(1 + g); side.add(b); aimed.push(b); }
  // beacon beam: the texture repeats upwards
  const beam = new Mesher();
  for (const [a, b] of [[[41.3, -8.7], [41.7, -8.7]], [[41.7, -8.7], [41.7, -8.3]], [[41.7, -8.3], [41.3, -8.3]], [[41.3, -8.3], [41.3, -8.7]]]) beam.quad([[a[0], 30, a[1]], [b[0], 30, b[1]], [b[0], 1, b[1]], [a[0], 1, a[1]]], [[0, 0], [1, 0], [1, 4], [0, 4]], 1);
  side.add(new T.Mesh(beam.done(), mat('entity/beacon_beam', { clear: 1, glow: 1 })));
}

// ---- bodies ----
function limb(parent, at, ...boxes) { const g = new T.Group(); g.rotation.order = 'ZYX'; g.position.set(...at); g.add(...boxes); parent.add(g); return g; }
function body(paths, pose) {
  const out = new T.Group(), g = new T.Group();
  g.scale.set(-.0586, -.0586, .0586); g.position.y = 1.407; out.add(g);
  const flash = [], armor = [], skin = mat(paths.skin, paths.look), over = new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const make = (at, uv, from, size, uvLeft) => {
    const main = box(skin, uvLeft || uv, from, size), f = new T.Mesh(main.geometry, over);
    flash.push(f);
    const l = limb(g, at, main, f);
    l.wear = (path, grow) => {
      const a = box(mat(path, { hand: 1, fx: 'armor' }), uv, from, size, grow, 64, 32), s = new T.Mesh(a.geometry, mat('misc/enchanted_glint_armor', { add: 1, scroll: 1, color: '#5a34a0' }));
      s.material.depthFunc = T.EqualDepth;
      a.add(s); armor.push(a); l.add(a);
    };
    return l;
  };
  const p = {
    head: make([0, 0, 0], [0, 0], [-4, -8, -4], [8, 8, 8]), body: make([0, 0, 0], [16, 16], [-4, 0, -2], [8, 12, 4]),
    right: make([-5, 2, 0], [40, 16], [-3, -2, -2], [4, 12, 4]), left: make([5, 2, 0], [40, 16], [-1, -2, -2], [4, 12, 4], paths.old ? null : [32, 48]),
    legR: make([-1.9, 12, 0], [0, 16], [-2, 0, -2], [4, 12, 4]), legL: make([1.9, 12, 0], [0, 16], [-2, 0, -2], [4, 12, 4], paths.old ? null : [16, 48]),
  };
  if (paths.armor) {
    const top = 'entity/equipment/humanoid/netherite', legs = 'entity/equipment/humanoid_leggings/netherite';
    for (const k of ['body', 'legR', 'legL']) p[k].wear(legs, .5);
    for (const k of ['body', 'right', 'left', 'legR', 'legL']) p[k].wear(top, 1);
  }
  pose?.(p);
  return { out, p, flash, armor, over };
}
function creeper() {
  const out = new T.Group(), g = new T.Group(), m = mat('entity/creeper/creeper', { mob: 1 }), b = (uv, a, s) => box(m, uv, a, s, 0, 64, 32);
  g.scale.set(-.0625, -.0625, .0625); g.position.y = 1.5; out.add(g);
  g.add(b([0, 0], [-4, -2, -4], [8, 8, 8]), b([16, 16], [-4, 6, -2], [8, 12, 4]));
  for (const x of [-4, 0]) for (const z of [-6, 2]) g.add(b([0, 16], [x, 18, z], [4, 6, 4]));
  return out;
}
/** Hand of a model: items hang here in block units. */
function hand(arm, left) {
  const g = new T.Group(), a = new T.Group(), b = new T.Group();
  g.scale.setScalar(16); g.rotation.x = -Math.PI / 2; a.rotation.y = Math.PI; b.position.set((left ? -1 : 1) / 16, .125, -.625);
  g.add(a); a.add(b); arm.add(g);
  return b;
}

// ---- stage ----
let renderer, hud, holder, cam, handCam, world, mobs, hands, foe, foeR, foeL, zombie, crystal, sun, shadow, crits, boom, arrow, things, yaw = 0, pitch = 0, dirty = true, visible = true;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const boomMats = [], slashMats = [], popMats = [];
let frozen = null, clouds, pop, aimed = [], dome, menuScene, menuMat, slash, menuKey, skyKey;
const HIDDEN = new T.MeshBasicMaterial({ visible: false });
const behind = {}; // things behind the wall: players, crystals, items

export async function start(box3d, load) {
  holder = box3d;
  const gl = document.createElement('canvas');
  renderer = new T.WebGLRenderer({ canvas: gl, antialias: true });
  renderer.outputColorSpace = T.LinearSRGBColorSpace;
  renderer.autoClear = false;
  hud = holder.querySelector('canvas');
  holder.prepend(gl);
  let fx;
  [base, fx, menus] = await Promise.all([load('preview'), load('fx'), load('menus')]);
  fxCode = fx['@fx'];
  await document.fonts?.load('700 38px "Pixelify Sans"').catch(() => {});

  world = new T.Scene(); mobs = new T.Scene(); hands = new T.Scene();
  cam = new T.PerspectiveCamera(62, W / H, .05, 200); handCam = new T.PerspectiveCamera(70, W / H, .05, 10);
  buildWorld(world); shieldMesh();
  foe = body({ skin: 'entity/player/wide/steve', look: {}, armor: true });
  foe.out.rotation.y = Math.PI; world.add(foe.out);
  foeR = hand(foe.p.right); foeL = hand(foe.p.left, true);
  zombie = body({ skin: 'entity/zombie/zombie', look: { mob: 1 }, old: true }, p => { p.right.rotation.x = p.left.rotation.x = -1.5; });
  zombie.flash.forEach(f => { f.visible = false; });
  zombie.out.rotation.y = Math.PI; zombie.out.position.set(-4.2, 0, -5.4);
  const cr = creeper(); cr.rotation.y = Math.PI - .4; cr.position.set(-6.1, 0, -5.6);
  mobs.add(zombie.out, cr);

  crystal = new T.Group();
  const cm = mat('entity/end_crystal/end_crystal', { glow: 1 }), cube = uv => box(cm, uv, [-4, -4, -4], [8, 8, 8], 0, 64, 32);
  const tilt = new T.Quaternion().setFromAxisAngle(new T.Vector3(.7071, 0, .7071), Math.PI / 3), rings = [cube([0, 0]), cube([0, 0]), cube([32, 0])];
  rings[1].scale.setScalar(.875); rings[2].scale.setScalar(.875);
  rings.forEach((r, i) => { r.quaternion.copy(tilt); if (i) rings[i - 1].add(r); });
  const spin = new T.Group(); spin.add(rings[0]); spin.scale.setScalar(.125); crystal.add(spin); crystal.spin = spin;
  crystal.position.set(3.5, 2, -3.5); world.add(crystal);

  shadow = new T.Mesh(new T.PlaneGeometry(1.2, 1.2).setAttribute('color', new T.Float32BufferAttribute(Array(12).fill(1), 3)), mat('misc/shadow', { clear: 1, soft: 1 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .01; world.add(shadow);
  sun = new T.Sprite(new T.SpriteMaterial({ blending: T.AdditiveBlending, fog: false, depthWrite: false })); sun.scale.setScalar(26); world.add(sun);
  crits = new T.Group();
  const critMat = new T.SpriteMaterial({ alphaTest: .1 });
  for (let i = 0; i < 14; i++) crits.add(new T.Sprite(critMat));
  crits.mat = critMat; world.add(crits);
  boom = new T.Group();
  for (let i = 0; i < 8; i++) boomMats.push(new T.SpriteMaterial({ alphaTest: .1, color: '#dddddd' }));
  for (let i = 0; i < 7; i++) { const s = new T.Sprite(boomMats[0]); s.position.set(2.4 + Math.sin(i * 2.4), .9 + Math.cos(i * 1.7) * .7, -2 + Math.cos(i * 2.4)); s.scale.setScalar(1.7); boom.add(s); }
  world.add(boom);
  for (let i = 0; i < 8; i++) slashMats.push(new T.SpriteMaterial({ alphaTest: .1, color: '#e8e8e8' }));
  slash = new T.Sprite(slashMats[0]); slash.position.set(0, 1.15, .75); slash.scale.setScalar(1.9); world.add(slash);
  for (let i = 0; i < 8; i++) for (const color of ['#ffe640', '#50e650']) popMats.push(new T.SpriteMaterial({ alphaTest: .1, color }));
  pop = new T.Group(); for (let i = 0; i < 44; i++) pop.add(new T.Sprite(popMats[0])); world.add(pop);
  clouds = new T.Group(); world.add(clouds);
  const fluff = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .75, fog: false });
  for (const [x, z, w, d] of [[-38, -60, 24, 12], [-30, -52, 12, 14], [6, -74, 30, 12], [18, -64, 12, 12], [44, -48, 24, 18], [-64, -30, 18, 24], [-4, -40, 12, 6]]) { const c = new T.Mesh(new T.BoxGeometry(w, 3, d), fluff); c.position.set(x, 27, z); clouds.add(c); }
  // hidden behind the wall
  const scene = k => (behind[k] = new T.Scene());
  const mate = body({ skin: 'entity/player/wide/steve', look: { mate: 1 }, armor: true });
  mate.out.rotation.y = Math.PI + .3; mate.out.position.set(-5.2, 0, -5.4); mate.flash.forEach(f => { f.visible = true; }); mate.p.right.rotation.x = -.6;
  behind.mate = mate; scene('espplayers').add(mate.out);
  const c2 = crystal.clone(); c2.position.set(-2.7, .6, -5.6); behind.c2 = c2; scene('espcrystals').add(c2);
  for (const [k, o] of [['espplayers', mate.out], ['espcrystals', c2]]) { // what the styles need: a colored skin and the edges
    const b = behind[k], meshes = [];
    b.line = new T.LineBasicMaterial(); b.over = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    o.traverse(m => { if (m.isMesh && m.material !== mate.over && !m.material.userData.o?.scroll) meshes.push(m); });
    b.parts = meshes.map(m => { const edges = new T.LineSegments(new T.EdgesGeometry(m.geometry), b.line), skin = new T.Mesh(m.geometry, b.over); m.add(edges, skin); return { m, look: m.material, edges, skin }; });
  }
  const ch = new T.Group(), wood = mat('entity/chest/trapped', { hand: 1 });
  ch.add(box(wood, [0, 19], [1, 0, 1], [14, 10, 14]), box(wood, [0, 0], [1, 9.01, 1], [14, 5, 14]), box(wood, [0, 0], [7, 7, 15], [2, 4, 1]));
  ch.scale.setScalar(1 / 16); ch.position.set(-6.9, 0, -6); scene('espitems').add(ch);
  dome = new T.Mesh(new T.SphereGeometry(120, 32, 24)); dome.renderOrder = -5; dome.visible = false; world.add(dome);
  menuScene = new T.Scene(); menuScene.add(new T.Mesh(new T.PlaneGeometry(2, 2))); menuScene.children[0].frustumCulled = false;
  arrow = new T.Group();
  const am = new Mesher();
  for (const [dy, dz] of [[.16, 0], [0, .16]]) am.quad([[-.5, dy, dz], [.5, dy, dz], [.5, -dy, -dz], [-.5, -dy, -dz]], [[0, 0], [.5, 0], [.5, 5 / 32], [0, 5 / 32]], 1);
  const ag = am.done();
  for (const [x, y, z, r] of [[-1.1, 1.5, 1, .3], [.9, 1.1, .6, 2.9], [1.5, 1.9, -.4, .1]]) { const a = new T.Mesh(ag, mat('entity/projectiles/arrow', {})); a.position.set(x, y, z); a.rotation.y = r; arrow.add(a); }
  world.add(arrow);
  things = new T.Group(); world.add(things);

  let from = null;
  hud.onpointerdown = e => { from = [e.clientX, e.clientY, yaw, pitch]; hud.setPointerCapture(e.pointerId); };
  hud.onpointermove = e => { if (from) turn(from[2] - (e.clientX - from[0]) * .4, from[3] + (e.clientY - from[1]) * .3); };
  hud.onpointerup = hud.onpointercancel = () => { from = null; };
  hud.onkeydown = e => {
    const d = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] }[e.key];
    if (d) { e.preventDefault(); turn(yaw + d[0], pitch + d[1]); }
  };
  new ResizeObserver(() => { dirty = true; }).observe(holder);
  new IntersectionObserver(e => { visible = e.at(-1).isIntersecting; }).observe(holder);
  requestAnimationFrame(loop);
}
function turn(y, p) { yaw = y; pitch = Math.max(Math.min(2, view.pitch), Math.min(75, p)); dirty = true; }

const done = new Map();
/** The files of one part that the preview can show, in the chosen style and colors. */
async function dressed(n, d, parts, options, color, load) {
  if (n === 'containers' && borrowed(n, options)) { d = Object.fromEntries(Object.entries(await load('darkgui')).filter(([p]) => isPanel(p))); options = { ...options, darkgui: options.containers }; n = 'darkgui'; }
  const style = variant(n, parts, options), out = {};
  for (const [p, v] of Object.entries(d)) if (p[0] !== '@' || n === 'sky') out[p] = v;
  for (const [p, v] of Object.entries(d)) if (style && p.startsWith(`@${style}/`)) out[p.slice(style.length + 2)] = v;
  if (n === 'darkgui' && parts.has('hotbar')) for (const p in out) if (p.includes('/hotbar')) delete out[p];
  for (const p in out) if (p.endsWith('.png') && p in base) {
    const key = [n, p, style, color, options[n]?.color, out[p].length].join();
    if (!done.has(key)) {
      if (done.size > 600) done.clear();
      const raw = Uint8Array.from(atob(out[p].slice(4)), c => c.charCodeAt(0)), b = await finish(n, p, raw, parts, options, color);
      done.set(key, b === raw ? out[p] : 'b64:' + btoa(Array.from(b, c => String.fromCharCode(c)).join('')));
    }
    out[p] = done.get(key);
  }
  return out;
}
let ticket = 0;
/** Shows these parts in this situation. */
export async function draw(parts, options, scene, color, load) {
  const mine = ++ticket, names = SEEN.filter(p => parts.has(p)), got = await Promise.all(names.map(async n => dressed(n, await load(n), parts, options, color, load)));
  const next = Object.fromEntries(names.map((n, i) => [n, got[i]]));
  const want = new Set(Object.keys(base));
  for (const f of got) for (const p in f) if (want.has(p) || /pvp_fill_splash|breach_overlay|draw_bow_pulling_2|cobweb_frame|pvp_bright|pvp_rocket_3/.test(p)) want.add(p);
  const pictures = [...want].filter(p => p.endsWith('.png'));
  if (scene === 'menu') for (let i = 0; i < 6; i++) { const p = `textures/gui/title/background/panorama_${i}.png`; if (next.panorama?.[p]) pictures.push(p); }
  await Promise.all(pictures.map(p => { for (const n in next) if (next[n][p]) return image(next[n][p]); return image(base[p]); }));
  if (mine !== ticket) return;
  data = next; on = new Set(parts); opt = options; accent = color;
  if (view !== VIEWS[scene] || !ready.shown) { const v = VIEWS[scene]; if (!ready.shown || v.at !== view.at || v.yaw !== view.yaw) { yaw = v.yaw; pitch = v.pitch; } view = v; ready.shown = true; }
  dress();
  dirty = true;
}

let stars;
/** The star cloud on players and crystals in the galaxy style. */
function space() {
  if (!stars) {
    const c = canvas(64, 64), x = c.getContext('2d');
    for (let i = 0; i < 64; i++) for (let j = 0; j < 64; j++) {
      const a = Math.sin(i * .21 + Math.sin(j * .17) * 2) * .5 + .5, b = Math.sin(j * .23 + i * .11) * .5 + .5, s = Math.sin(i * 127.1 + j * 311.7) * 43758.5, star = s - Math.floor(s) > .97;
      x.fillStyle = star ? '#fff' : `rgb(${40 + 90 * a},${20 + 80 * a * b},${110 + 110 * b})`; x.fillRect(i, j, 1, 1);
    }
    stars = texture(c);
  }
  return stars;
}

/** Puts the current textures, colors and items into the scene. */
function dress() {
  const night = view.night && !on.has('fullbright'), dim = night ? [.2, .22, .32] : [1, 1, 1];
  for (const k in modes) modes[k].value = on.has(FXPART[k]) ? FX[opt[FXPART[k]].style] : -1;
  for (const m of mats.values()) {
    const { path, o } = m.userData, i = img(path);
    m.map = i ? texture(i, o.frames) : null;
    m.visible = !!i && !(on.has('xray') && PLAIN.has(path));
    const season = on.has('season') && (path === 'block/oak_leaves' ? 1 : LOOK[path]?.color && !path.includes('water') ? 0 : -1);
    m.color.set(season >= 0 && season !== false ? SEASON[opt.season.style][season] : o.color || '#ffffff');
    if (!o.glow && !o.add && !(o.mob && on.has('mobwalls')) && !(o.mate && on.has('espplayers'))) { m.color.r *= dim[0]; m.color.g *= dim[1]; m.color.b *= dim[2]; }
    if (o.lava) { m.transparent = on.has('clearlava'); m.opacity = m.transparent ? .32 : 1; m.depthWrite = !m.transparent; }
    if (o.soft) m.opacity = .5;
    m.needsUpdate = true;
  }
  ores.forEach(m => { m.visible = on.has('xray'); });
  dressSky();
  const sky = view.fog ? '#4a1410' : view.night ? '#0a1024' : '#8cb6fc';
  world.background = new T.Color(sky);
  world.fog = view.fog && !on.has('nofog') ? new T.Fog(sky, 1, 11) : null;
  mobs.fog = world.fog;
  sun.material.map = texture(img('environment/celestial/sun')); sun.visible = !view.night && !view.fog; sun.material.needsUpdate = true;
  crits.mat.map = texture(img('particle/critical_hit')); crits.mat.color.set(on.has('crits') ? '#dcdcdc' : '#a8a8a8'); crits.mat.needsUpdate = true;
  boomMats.forEach((m, i) => { m.map = texture(img(`particle/explosion_${i * 2}`)); m.needsUpdate = true; });
  clouds.visible = !view.bare && !view.night && !on.has('clouds');
  popMats.forEach((m, i) => { m.map = texture(img('particle/glitter_' + (i >> 1))); m.needsUpdate = true; });
  slashMats.forEach((m, i) => { m.map = texture(img('particle/sweep_' + i)); m.needsUpdate = true; });
  behind.mate.over.opacity = 0;
  for (const k of ['espplayers', 'espcrystals']) if (on.has(k)) {
    const b = behind[k], { style, color } = opt[k];
    b.line.color.set(color); b.over.color.set(style === 'galaxy' ? '#fff' : color); b.over.opacity = { frame: .32, tinted: .45, plain: 0, lines: 0, hologram: .4 }[style] ?? 1;
    b.over.map = style === 'galaxy' ? space() : null; b.over.needsUpdate = true;
    for (const p of b.parts) { p.edges.visible = ['frame', 'lines', 'hologram'].includes(style); p.skin.visible = b.over.opacity > 0; p.m.material = style === 'lines' || style === 'hologram' ? HIDDEN : p.look; }
  }
  behind.mate.armor.forEach(a => { a.visible = true; });
  arrow.visible = !!view.arrows;
  sides[0].visible = mobs.visible = crystal.visible = !view.bare; sides[1].visible = !!view.bare;
  foe.out.visible = !view.bare; shadow.visible = !view.bare && !!img('misc/shadow') && !on.has('shadow');
  foe.armor.forEach(a => { a.visible = !!view.armor; });
  foe.over.color.set(on.has('hitflash') ? opt.hitflash.color : '#ff0000'); foe.over.opacity = on.has('hitflash') ? opt.hitflash.at / 100 : .3;
  foe.p.right.rotation.x = -.35; foe.p.left.rotation.set(view.block ? -.94 : -.35, view.block ? .52 : 0, 0);
  if (view.aim) { foe.p.right.rotation.set(-1.57, -.1, 0); foe.p.left.rotation.set(-1.57, .5, 0); }
  things.clear();
  const thing = (name, tint, size, ...at) => { const m = itemMesh(name, tint); m.scale.setScalar(size); m.position.set(...at); things.add(m); };
  if (view.pearl) { const b = on.has('pearlthrow'); thing(b ? 'pvp_bright_ender_pearl' : 'ender_pearl', b && opt.pearlthrow.color, .4, 1.25, 1.9, .6); }
  if (view.drop) thing(view.drop, view.drop === 'golden_apple' && on.has('gapple') && opt.gapple.color, .8, 1, 1.3, 1.2);
  if (view.loot) [['totem_of_undying', -1.5], ['enchanted_golden_apple', -.75, on.has('gapple') && opt.gapple.color], ['netherite_axe', .75], ['mace', 1.5]].forEach(([n, x, c]) => thing(n, c, on.has('loot') ? 1 : .5, x, on.has('loot') ? .6 : .3, 1.1));
  foeR.clear(); foeL.clear(); hands.clear();
  const heat = view.eat && on.has('eating') ? opt.eating.color : view.aim && on.has('foebow') ? opt.foebow.color : null;
  if (view.held) foeR.add(posed(itemMesh(view.held, heat, view.n), view.n && on.has('count') ? 'count' : view.held, 'thirdperson'));
  const pose = view.block ? 'shield_blocking' : 'shield';
  if (view.off) foeL.add(posed(on.has('totemhand') ? itemMesh('pvp_bright_' + view.off, opt.totemhand.color) : itemMesh(view.off), 'generated', 'thirdperson', true));
  else if (view.held && !view.aim) foeL.add(posed(shieldMesh(view.block && on.has('blocking') && opt.blocking.color), pose, 'thirdperson', true));
  const film = view.cooldown ? on.has('shieldcd') && opt.shieldcd.color : view.low && on.has('shieldlow') && opt.shieldlow.color;
  const mine = view.hand || 'netherite_sword';
  const r = new T.Group(), l = new T.Group();
  r.position.set(.56, -.52, -.72); l.position.set(-.56, -.52, -.72);
  r.add(posed(itemMesh(mine, view.low && on.has('lowdur') ? opt.lowdur.color : null), mine, 'firstperson'));
  l.add(posed(shieldMesh(film), 'shield', 'firstperson', true));
  if (!view.scope && !view.bare) hands.add(r, l);
}

/** The sky and menu parts bring their own shader, the same one as in the pack. */
function dressSky() {
  const s = data.sky, want = s && !view.fog && (opt.sky.when === 'always' || view.night) ? opt.sky.style : '';
  dome.visible = !!want;
  if (want && want !== skyKey) {
    skyKey = want;
    dome.material = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: { fxTime: clock }, glslVersion: T.GLSL3,
      vertexShader: 'out vec3 dir; void main() { dir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float fxTime; in vec3 dir; out vec4 colorOut;\n' + s['@common'] + s['@' + want] + 'void main() { vec3 d = normalize(dir)' + (want === 'galaxy' ? ' * vec3(-1.0, 1.0, -1.0)' : '') + '; colorOut = vec4(pvpSky(normalize(vec3(d.x, max(d.y, 0.0), d.z)), fxTime), 1.0); }' });
  }
  if (!view.menu) return;
  const p = data.panorama, style = p ? opt.panorama.style : 'none', key = style + accent;
  if (key === menuKey) return;
  menuKey = key;
  const uniforms = { turnAt: { value: 0 }, ScreenSize: { value: new T.Vector2() }, Sampler0: { value: null } };
  const vert = 'uniform float turnAt; uniform vec2 ScreenSize; out vec3 texCoord0; flat out vec3 camFwd; flat out float camTurns;\nvoid main() { float a = turnAt * 6.2831853; mat3 r = mat3(cos(a), 0.0, -sin(a), 0.0, 1.0, 0.0, sin(a), 0.0, cos(a)); camTurns = turnAt; camFwd = r * vec3(0.0, 0.0, 1.0); texCoord0 = r * vec3(position.x * 0.916 * ScreenSize.x / ScreenSize.y, position.y * ' + (style === 'edge' ? '-0.916' : '0.916') + ', 1.0); gl_Position = vec4(position.xy, 0.0, 1.0); }';
  let frag = 'out vec4 fragColor; void main() { fragColor = vec4(0.36, 0.55, 0.8, 1.0); }';
  if (style === 'edge') {
    const faces = [1, 3, 5, 4, 0, 2].map(i => img('gui/title/background/panorama_' + i)), cube = new T.CubeTexture(faces);
    cube.magFilter = cube.minFilter = T.NearestFilter; cube.generateMipmaps = false; cube.needsUpdate = true; uniforms.Sampler0.value = cube;
    frag = plainGlsl(p['shaders/core/panorama.fsh']).replaceAll('vec3(0.251, 0.863, 1.0)', `vec3(${[1, 3, 5].map(i => (parseInt(accent.slice(i, i + 2), 16) / 255).toFixed(3)).join(', ')})`);
  } else if (p) frag = 'uniform vec2 ScreenSize;\n' + plainGlsl(menus['@head']) + menus['@common'] + menus['@' + style] + menus['@main'];
  menuMat = new T.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: frag, glslVersion: T.GLSL3, depthTest: false });
  menuScene.children[0].material = menuMat;
}

/** Stops the clock at t seconds, for taking pictures. */
export const freeze = t => { frozen = dirty = true; frame(t); };
let last = 0;
function loop(now) {
  requestAnimationFrame(loop);
  if (frozen || !ready.shown || !visible || document.hidden || now - last < 32 || (still.matches && !dirty)) return;
  last = now;
  frame(still.matches ? .2 : now / 1000);
}
function frame(t) {
  const w = holder.clientWidth, h = holder.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(devicePixelRatio || 1, 2), size = renderer.getSize(new T.Vector2());
  if (size.x !== w || size.y !== h || renderer.getPixelRatio() !== dpr) { renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); dirty = true; }
  const [x, y, z] = view.at, a = yaw * RAD, b = pitch * RAD;
  cam.position.set(x + view.r * Math.sin(a) * Math.cos(b), y + view.r * Math.sin(b), z + view.r * Math.cos(a) * Math.cos(b));
  cam.lookAt(x, y, z); cam.fov = view.scope ? 16 : 62; cam.updateProjectionMatrix();
  clock.value = t; dome.position.copy(cam.position);
  sun.position.set(cam.position.x + 45, 42, cam.position.z - 75);
  for (const { map, userData: { o } } of mats.values()) {
    if (map?.userData.n) map.offset.y = (Math.floor(t * 8) % map.userData.n) / map.userData.n;
    if (o.scroll && on.has('glintcolor')) {
      const g = opt.glintcolor;
      if (g.style === 'color') o.mat.color.set(g.color); else o.mat.color.setHSL(g.style === 'void' ? .72 + .08 * Math.sin(t * 1.5) : t * .3 % 1, 1, .55);
      o.mat.color.multiplyScalar(2.4);
    }
    if (o.scroll && map) map.offset.set(t * .06 % 1, t * .1 % 1);
  }
  if (view.pearl || view.loot) things.children.forEach(m => { m.rotation.y = view.pearl ? .2 : t; });
  crystal.spin.rotation.y = t * 1.6; crystal.spin.position.y = Math.sin(t * 2.2) * .12;
  foe.p.right.rotation.z = Math.cos(t * 1.8) * .05 + .05; foe.p.left.rotation.z = -foe.p.right.rotation.z;
  const beat = t % 1.8, hurt = view.hurt && beat < .7;
  foe.flash.forEach(f => { f.visible = !!hurt; });
  crits.visible = !!view.hurt && beat < 1.1;
  crits.children.forEach((s, i) => {
    const q = i * 2.4, d = .3 + beat * (.7 + (i % 3) * .25);
    s.position.set(Math.sin(q) * d, 1.2 + Math.cos(i * 1.7) * .5 + beat * .3 - beat * beat * .5, Math.cos(q) * d + .15);
    s.scale.setScalar(on.has('critstyle') ? .32 : on.has('crits') ? .24 : .14);
  });
  pop.visible = !!view.pop;
  if (view.pop) pop.children.forEach((s, i) => {
    const age = (t * .7 + i * .618) % 1, q = i * 2.4, d = .25 + age * (1 + i % 3 * .5);
    s.position.set(Math.sin(q) * d, 1.1 + Math.cos(i * 1.3) * .5 + age * .9 - age * age * .8, Math.cos(q) * d + .2);
    s.material = popMats[(7 - Math.floor(age * 7.99)) * 2 + i % 2]; s.scale.setScalar(on.has('smalltotem') ? .1 : .3);
  });
  slash.visible = !!view.hurt && !view.bare && beat < .5; if (slash.visible) slash.material = slashMats[Math.min(7, Math.floor(beat * 16))];
  const mark = on.has('outline') ? opt.outline.style === 'rainbow' ? new T.Color().setHSL(t * .4 % 1, 1, .5) : new T.Color(opt.outline.color) : new T.Color('#101010');
  aimed.forEach((a, i) => { a.material.color.copy(mark); a.visible = !i || on.has('outline'); });
  behind.c2.children[0].rotation.y = t * 1.6;
  for (const k of ['espplayers', 'espcrystals']) if (on.has(k)) {
    const { style, color } = opt[k];
    if (style === 'rainbow') behind[k].over.color.setHSL(t * .5 % 1, 1, .5);
    if (style === 'pulse') behind[k].over.color.set(color).multiplyScalar(.75 + .25 * Math.sin(t * 6));
  }
  const e = Math.floor(t % 3 * 9);
  boom.visible = !!view.boom && (!on.has('explosions') || on.has('boom')) && e < 8;
  if (boom.visible) boom.children.forEach(s => { s.material = boomMats[e]; });

  renderer.clear();
  if (view.menu) {
    menuMat.uniforms.turnAt.value = t / 150 % 1; menuMat.uniforms.ScreenSize.value.set(w * dpr, h * dpr);
    renderer.render(menuScene, handCam);
    if (dirty) drawHud(t);
    dirty = false;
    return;
  }
  renderer.render(world, cam);
  if (!view.bare) {
    const show = [[mobs, on.has('mobwalls')], ...['espplayers', 'espcrystals', 'espitems'].map(k => [behind[k], on.has(k)])];
    for (const [s, through] of show.sort((a, b) => a[1] - b[1])) { if (through) renderer.clearDepth(); renderer.render(s, cam); }
  }
  renderer.clearDepth();
  renderer.render(hands, handCam);
  if (dirty || view.fire || on.has('rgb')) drawHud(t);
  dirty = false;
}

// ---- what lies flat on the screen ----
function drawHud(t) {
  const k = Math.min(4, Math.max(1, Math.ceil(holder.clientWidth * Math.min(devicePixelRatio || 1, 2) / W)));
  if (hud.width !== W * k) { hud.width = W * k; hud.height = H * k; }
  const c = hud.getContext('2d');
  c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H); c.imageSmoothingEnabled = false;
  if (view.menu) {
    const logo = img('gui/title/minecraft'), ed = img('gui/title/edition'), b = img('gui/sprites/widget/button');
    c.drawImage(logo, 0, 0, logo.width, logo.height * 44 / 64, W / 2 - 128, 24, 256, 44);
    c.drawImage(ed, 0, 0, ed.width, ed.height * 14 / 16, W / 2 - 64, 61, 128, 14);
    c.font = '500 11px "Pixelify Sans",monospace'; c.textAlign = 'center';
    ['Singleplayer', 'Multiplayer', 'Options...'].forEach((n, i) => { const y = 104 + i * 24, q = b.width / 200; c.drawImage(b, 0, 0, 100 * q, b.height, W / 2 - 100, y, 100, 20); c.drawImage(b, b.width - 100 * q, 0, 100 * q, b.height, W / 2, y, 100, 20); c.fillStyle = '#222'; c.fillText(n, W / 2 + 1, y + 15); c.fillStyle = '#fff'; c.fillText(n, W / 2, y + 14); });
    return;
  }
  const rect = (col, ...r) => { c.fillStyle = col; c.fillRect(...r); }, gui = n => img('gui/sprites/hud/' + n);
  if (!on.has('overlays')) {
    const v = c.createRadialGradient(W / 2, H / 2, 90, W / 2, H / 2, 260); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)');
    rect(v, 0, 0, W, H);
  }
  if (view.scope) { const s = img('misc/spyglass_scope'); if (s) c.drawImage(s, (W - H) / 2, 0, H, H); rect('#000', 0, 0, (W - H) / 2, H); rect('#000', (W + H) / 2, 0, (W - H) / 2, H); }
  if (view.fire) {
    const f = img('block/fire_1'), n = f.height / f.width, s = f.width;
    c.globalAlpha = .9;
    for (const x of [30, 206]) c.drawImage(f, 0, Math.floor(t * 12 % n) * s, s, s, x, H - 175, 190, 190);
    c.globalAlpha = 1;
  }
  const text = (n, x, y) => { c.font = '500 10px "Pixelify Sans",monospace'; c.textAlign = 'right'; c.fillStyle = '#222'; c.fillText(n, x + 1, y + 1); c.fillStyle = '#fff'; c.fillText(n, x, y); };
  if (!view.inventory) {
    const cx = W / 2 - 7, cy = H / 2 - 7;
    if (on.has('crosshair')) { c.fillStyle = '#fff'; for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) if (CROSS[opt.crosshair.shape](x, y)) c.fillRect(cx + x, cy + y, 1, 1); } else c.drawImage(gui('crosshair'), cx, cy);
    if (view.charge) { const p = gui('crosshair_attack_indicator_progress'); c.drawImage(gui('crosshair_attack_indicator_background'), W / 2 - 8, cy + 16, 16, 4); c.drawImage(p, 0, 0, p.width * view.charge / 16, p.height, W / 2 - 8, cy + 16, view.charge, 4); }
  }
  const hx = W / 2 - 91, hy = H - 22, few = view.few;
  c.drawImage(gui('hotbar'), hx, hy, 182, 22); const sel = gui('hotbar_selection'), many = sel.height > sel.width * 2 ? sel.height / 23 : 1;
  c.drawImage(sel, 0, Math.floor(t * 10 % many) * (sel.height / many), sel.width, sel.height / many, hx - 1, hy - 1, 24, 23);
  const xp = gui('experience_bar_progress'), xs = xp.width / 182, xn = xp.height / 5 / xs; c.drawImage(gui('experience_bar_background'), hx, hy - 7, 182, 5); c.drawImage(xp, 0, Math.floor(t * 10 % xn) * 5 * xs, 120 * xs, 5 * xs, hx, hy - 7, 120, 5);
  if (on.has('hotbar') && !on.has('rgb') && !on.has('darkgui')) { c.strokeStyle = accent; c.lineWidth = 1; c.strokeRect(hx - .5, hy - .5, 23, 22); }
  const slots = [[view.hand || 'netherite_sword', 0], ['netherite_axe', 0], ['golden_apple', few ? 3 : 12], ['enchanted_golden_apple', 7], ['ender_pearl', few ? 2 : 14], ['mace', 0], ['wind_charge', 32], ['splash_potion', 0], ['cooked_beef', 64]];
  const icons = slots.map(([n, count], i) => {
    let col = null;
    if (n === 'enchanted_golden_apple' && on.has('gapple')) col = opt.gapple.color;
    if (count && on.has('lowstack') && count <= opt.lowstack.at) col = opt.lowstack.color;
    if (i < 2 && view.low && on.has('lowdur')) col = opt.lowdur.color;
    if (n === 'ender_pearl' && view.cooldown && on.has('cooldown')) col = opt.cooldown.color;
    return sprite(n, col);
  });
  slots.forEach(([, n], i) => { c.drawImage(icons[i], hx + 3 + i * 20, hy + 3, 16, 16); if (n) text(n, hx + 20 + i * 20, hy + 19); });
  if (on.has('slotnumbers')) for (let i = 0; i < 9; i++) { rect('rgba(0,0,0,.67)', hx + 2 + i * 20, hy + 2, 5, 7); c.font = '500 8px "Pixelify Sans",monospace'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(i + 1, hx + 4.5 + i * 20, hy + 8); }
  for (let i = 0; i < 10; i++) {
    if (view.armor) c.drawImage(gui(i < 8 ? 'armor_full' : 'armor_empty'), hx + i * 8, hy - 27, 9, 9);
    c.drawImage(gui('heart/container'), hx + i * 8, hy - 17, 9, 9); if (i < view.life) c.drawImage(gui(view.withered ? 'heart/withered_full' : 'heart/full'), hx + i * 8, hy - 17, 9, 9);
    c.drawImage(gui('food_empty'), hx + 173 - i * 8, hy - 17, 9, 9); if (i < 8) c.drawImage(gui('food_full'), hx + 173 - i * 8, hy - 17, 9, 9);
  }
  if (view.inventory) {
    const i = img('gui/container/inventory'), s = i.width / 256;
    rect(on.has('widgets') ? 'rgba(0,0,0,.25)' : 'rgba(0,0,0,.6)', 0, 0, W, H);
    c.drawImage(i, 0, 0, 176 * s, 166 * s, W / 2 - 88, H / 2 - 83, 176, 166);
    icons.forEach((n, j) => { c.drawImage(n, W / 2 - 80 + j * 18, H / 2 + 59, 16, 16); if (slots[j][1]) text(slots[j][1], W / 2 - 63 + j * 18, H / 2 + 75); });
    c.font = '500 10px "Pixelify Sans",monospace'; c.textAlign = 'left'; c.fillStyle = on.has('containers') || on.has('darkgui') ? '#e1e1e1' : '#404040'; c.fillText('Crafting', W / 2 + 9, H / 2 - 69);
    // the mouse is on the second slot
    const tx = W / 2 - 52, ty = H / 2 + 6, slot = part => img('gui/sprites/container/slot_highlight_' + part);
    for (const part of ['back', 'front']) c.drawImage(slot(part), W / 2 - 66, H / 2 + 55, 24, 24);
    for (const n of ['background', 'frame']) nine(c, img('gui/sprites/tooltip/' + n), tx - 12, ty - 12, 124, 66);
    [['Netherite Axe', '#55ffff'], ['Sharpness V', '#aaa'], ['Efficiency V', '#aaa'], ['Unbreaking III', '#aaa']].forEach(([n, col], i) => { c.fillStyle = col; c.fillText(n, tx, ty + 8 + i * 10 + (i && 2)); });
  }
}
/** Stretches a tooltip picture, keeping its corners. */
function nine(c, im, x, y, w, h) {
  const s = im.width / 100, n = 10, X = [[0, n, x, n], [n, 80, x + n, w - 2 * n], [90, n, x + w - n, n]], Y = [[0, n, y, n], [n, 80, y + n, h - 2 * n], [90, n, y + h - n, n]];
  for (const [a, b, d, e] of X) for (const [f, g, i, j] of Y) c.drawImage(im, a * s, f * s, b * s, g * s, d, i, e, j);
}
