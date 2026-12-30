// Live preview: a small drawn scene that uses the real sprites of the chosen parts.
import { CROSS } from './builder.js';
export const SCENES = [['fight', 'Fight'], ['shield', 'Shield disabled'], ['low', 'Almost dead'], ['inventory', 'Inventory']];
const W = 426, H = 240, cache = new Map();

const image = b64 => {
  if (!cache.has(b64)) cache.set(b64, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/png;base64,' + b64; }));
  return cache.get(b64);
};
let turn = 0;
export async function draw(canvas, on, opt, scene, accent, load) {
  const mine = ++turn, buf = document.createElement('canvas');
  buf.width = W; buf.height = H;
  const c = buf.getContext('2d');
  c.imageSmoothingEnabled = false;
  const base = await load('preview');
  // sprite from a chosen part, or the vanilla one
  const from = async (part, path, name) => {
    const v = on.has(part) && (await load(part))['textures/' + path + '.png'];
    return image(v ? v.slice(4) : base[name]);
  };
  const tint = (img, hex, w = img.width, h = img.height) => {
    const t = document.createElement('canvas'); t.width = w; t.height = h;
    const x = t.getContext('2d'); x.imageSmoothingEnabled = false;
    x.drawImage(img, 0, 0, w, h);
    if (hex) { x.globalCompositeOperation = 'multiply'; x.fillStyle = hex; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-in'; x.drawImage(img, 0, 0, w, h); }
    return t;
  };
  const rect = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const sprite = async n => image(base[n === 'enchanted_golden_apple' ? 'golden_apple' : n]);

  // sky, far hills, ground
  const g = c.createLinearGradient(0, 0, 0, 150);
  g.addColorStop(0, '#6aa5ea'); g.addColorStop(1, '#c4dcf5');
  c.fillStyle = g; c.fillRect(0, 0, W, 150);
  for (let i = 0; i < 27; i++) { const h = 18 + Math.round(10 * Math.sin(i * .7) + 7 * Math.sin(i * 1.9)); rect('#7fa98a', i * 16, 140 - h, 16, h + 10); }
  for (let i = 0; i < 27; i++) { const h = 8 + Math.round(6 * Math.sin(i * 1.1 + 2)); rect('#5f9158', i * 16, 142 - h, 16, h + 10); }
  for (let y = 142, k = 0; y < H; y += 7 + k * 3, k++) rect(k % 2 ? '#578c3c' : '#5f9743', 0, y, W, 7 + k * 3);

  // blocks at both sides
  const block = async (img, x, y, s = 32) => { c.drawImage(img, x, y, s, s); rect('rgba(0,0,0,.12)', x, y + s - 3, s, 3); };
  const ore = await from('ores', 'block/diamond_ore', 'diamond_ore'), stone = await sprite('stone');
  await block(stone, 14, 88); await block(ore, 46, 88); await block(stone, 14, 120); await block(stone, 46, 120);
  await block(await from('anchor', 'block/respawn_anchor_side3', 'respawn_anchor_side3'), 330, 116);
  c.drawImage(await sprite('cobweb'), 376, 116, 32, 32);
  if (on.has('traps')) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(377, 117, 30, 30); }

  // opponent
  const ex = 213, ey = 58, hurt = scene === 'fight';
  if (!on.has('shadow')) { c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(ex, ey + 98, 26, 6, 0, 0, 7); c.fill(); }
  const foe = document.createElement('canvas'); foe.width = 60; foe.height = 100;
  const f = foe.getContext('2d'), fr = (col, ...r) => { f.fillStyle = col; f.fillRect(...r); };
  fr('#4a4145', 18, 0, 24, 24); fr('#c69076', 21, 9, 18, 12); fr('#5b534f', 18, 0, 24, 9); fr('#fff', 23, 12, 4, 3); fr('#fff', 33, 12, 4, 3); fr('#3a2f8c', 25, 12, 2, 3); fr('#3a2f8c', 33, 12, 2, 3);
  fr('#4d464b', 18, 24, 24, 36); fr('#645b61', 21, 27, 18, 10); fr('#37323a', 18, 52, 24, 4);
  fr('#443d43', 6, 24, 12, 34); fr('#443d43', 42, 24, 12, 34); fr('#c69076', 6, 54, 12, 6); fr('#c69076', 42, 54, 12, 6);
  fr('#3b353b', 18, 60, 12, 36); fr('#443d44', 30, 60, 12, 36); fr('#2a262b', 18, 86, 24, 12);
  if (hurt) {
    f.globalCompositeOperation = 'source-atop';
    f.globalAlpha = on.has('hitflash') ? opt.hitflash.at / 100 : .3;
    fr(on.has('hitflash') ? opt.hitflash.color : '#ff0000', 0, 0, 60, 100);
  }
  c.drawImage(foe, ex - 30, ey);
  const gap = await sprite('golden_apple');
  c.drawImage(gap, ex - 36, ey + 48, 22, 22);
  if (on.has('count')) {
    c.font = '700 13px "Pixelify Sans",monospace'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#000'; c.fillStyle = '#fff';
    c.strokeText('12', ex - 25, ey + 66); c.fillText('12', ex - 25, ey + 66);
  }
  if (hurt) {
    const big = on.has('crits');
    for (const [x, y] of [[-34, 14], [28, 8], [36, 40], [-20, 34], [16, 58], [-40, 70]]) {
      const s = big ? 7 : 4; rect(big ? '#fff36b' : '#c9a86a', ex + x, ey + y - (s >> 1), 2, s); rect(big ? '#fff36b' : '#c9a86a', ex + x - (s >> 1) + 1, ey + y - 1, s, 2);
    }
    if (!on.has('explosions')) for (const [x, y, r] of [[-70, 60, 14], [-58, 48, 11], [-82, 46, 10]]) { c.fillStyle = 'rgba(235,235,235,.75)'; c.beginPath(); c.arc(ex + x, ey + y, r, 0, 7); c.fill(); }
  }

  if (scene === 'low') {
    const fire = await image(base.fire), short = on.has('fire'), h = short ? 34 : 100;
    c.globalAlpha = .85;
    for (const x of [40, 213]) c.drawImage(fire, x, H - h, 173, 100);
    c.globalAlpha = 1;
  }
  // own shield (left) and sword (right)
  const sh = tint(await sprite('shield'), null, 78, 143), down = on.has('smallshield') ? 34 : 0;
  c.save(); c.translate(on.has('smallshield') ? 24 : 34, 118 + down); c.rotate(.05); if (down) c.scale(.8, .8);
  const film = scene === 'shield' ? on.has('shieldcd') && opt.shieldcd.color : scene === 'low' && on.has('shieldlow') && opt.shieldlow.color;
  if (film) rect(film, 0, 0, 78, 143); else c.drawImage(sh, 0, 0);
  c.restore();
  const s = on.has('smallitems') ? 104 : 142, low = scene === 'low' && on.has('lowdur');
  const sword = tint(await sprite('netherite_sword'), low && opt.lowdur.color, s, s);
  c.save(); c.translate(W - 28, on.has('smallitems') ? 150 : 104); c.scale(-1, 1); c.drawImage(sword, 0, 0); c.restore();

  if (!on.has('overlays')) {
    const v = c.createRadialGradient(W / 2, H / 2, 90, W / 2, H / 2, 260); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)');
    c.fillStyle = v; c.fillRect(0, 0, W, H);
  }

  // hud
  if (scene !== 'inventory') {
    c.fillStyle = '#fff';
    const cx = W / 2 - 7 | 0, cy = H / 2 - 7 | 0, fn = on.has('crosshair') ? CROSS[opt.crosshair.shape] : (x, y) => (x === 7 && y > 2 && y < 12) || (y === 7 && x > 2 && x < 12);
    for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) if (fn(x, y)) c.fillRect(cx + x, cy + y, 1, 1);
    const charge = scene === 'fight' ? 11 : 16;
    rect('#222', W / 2 - 8, cy + 18, 16, 3); rect(on.has('attack') ? (charge === 16 ? '#7dff5a' : '#4deeff') : '#ddd', W / 2 - 8, cy + 18, charge, 3);
  }
  const hx = W / 2 - 91, hy = H - 22;
  c.drawImage(await from('hotbar', 'gui/sprites/hud/hotbar', 'hotbar'), hx, hy);
  c.drawImage(await from('hotbar', 'gui/sprites/hud/hotbar_selection', 'hotbar_selection'), hx - 1, hy - 1);
  if (on.has('hotbar')) { c.strokeStyle = accent; c.lineWidth = 1; c.strokeRect(hx - .5, hy - .5, 23, 22); }
  const few = scene === 'low' || scene === 'shield';
  const slots = [['netherite_sword', 0], ['netherite_axe', 0], ['golden_apple', few ? 3 : 12], ['enchanted_golden_apple', 5], ['ender_pearl', few ? 2 : 14], ['mace', 0], ['wind_charge', 32], ['experience_bottle', 48], ['cooked_beef', 64]];
  c.font = '500 10px "Pixelify Sans",monospace'; c.textAlign = 'right';
  for (const [i, [k, n]] of slots.entries()) {
    let col = null;
    if (k === 'enchanted_golden_apple' && on.has('gapple')) col = opt.gapple.color;
    if (n && on.has('lowstack') && n <= opt.lowstack.at) col = opt.lowstack.color;
    if (!n && low && k !== 'mace') col = opt.lowdur.color;
    if (k === 'ender_pearl' && scene === 'shield' && on.has('cooldown')) col = opt.cooldown.color;
    c.drawImage(tint(await sprite(k), col), hx + 3 + i * 20, hy + 3);
    if (n) { c.fillStyle = '#222'; c.fillText(n, hx + 21 + i * 20, hy + 20); c.fillStyle = '#fff'; c.fillText(n, hx + 20 + i * 20, hy + 19); }
  }
  const box = await sprite('heart/container'), full = await sprite('heart/full'), life = scene === 'low' ? 2 : scene === 'shield' ? 6 : 9;
  const fe = await sprite('food_empty'), ff = await sprite('food_full');
  for (let i = 0; i < 10; i++) {
    c.drawImage(box, hx + i * 8, hy - 17); if (i < life) c.drawImage(full, hx + i * 8, hy - 17);
    c.drawImage(fe, hx + 173 - i * 8, hy - 17); if (i < 8) c.drawImage(ff, hx + 173 - i * 8, hy - 17);
  }
  if (scene === 'inventory') {
    rect(on.has('widgets') ? 'rgba(0,0,0,.25)' : 'rgba(0,0,0,.6)', 0, 0, W, H);
    c.drawImage(await from('containers', 'gui/container/inventory', 'inventory'), 0, 0, 176, 166, W / 2 - 88, H / 2 - 83, 176, 166);
    for (const [i, [k]] of slots.entries()) c.drawImage(tint(await sprite(k), k === 'enchanted_golden_apple' && on.has('gapple') ? opt.gapple.color : null), W / 2 - 80 + i * 18, H / 2 + 59);
    c.font = '500 10px "Pixelify Sans",monospace'; c.textAlign = 'left'; c.fillStyle = on.has('containers') ? '#e1e1e1' : '#404040'; c.fillText('Crafting', W / 2 + 9, H / 2 - 69);
  }
  if (mine === turn) canvas.getContext('2d').drawImage(buf, 0, 0);
}
