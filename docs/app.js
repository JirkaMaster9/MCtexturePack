import { CATS, PARTS, PRESETS } from './parts.js';
import { build, zip, unzip } from './builder.js';
import { draw, SCENES } from './preview.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const byId = Object.fromEntries(PARTS.map(p => [p.id, p]));
const HEX = /^#[0-9a-f]{6}$/i;

const state = { ids: new Set(PRESETS[0].ids), opt: {}, scene: 'fight', name: 'Edge PvP', accent: '#40dcff' };
for (const p of PARTS) state.opt[p.id] = { color: p.color, ...(p.range && { [p.range[0]]: p.range[1] }), ...(p.select && { [p.select[0]]: p.select[1] }) };
let own = null;

// ---- saved setups: the same text goes in localStorage and in shared links ----
function pack() {
  const o = {};
  for (const p of PARTS) {
    const now = state.opt[p.id], d = {};
    if (p.color && now.color !== p.color) d.color = now.color;
    for (const x of [p.range, p.select]) if (x && now[x[0]] !== x[1]) d[x[0]] = now[x[0]];
    if (Object.keys(d).length) o[p.id] = d;
  }
  return JSON.stringify({ p: [...state.ids], o, n: state.name, a: state.accent });
}
function unpack(text) {
  const s = JSON.parse(text);
  if (!Array.isArray(s.p)) return;
  state.ids = new Set(s.p.filter(i => byId[i]));
  for (const p of PARTS) {
    const d = s.o?.[p.id] || {}, now = state.opt[p.id];
    if (p.color) now.color = HEX.test(d.color) ? d.color : p.color;
    if (p.range) { const v = Number(d[p.range[0]]); now[p.range[0]] = v >= p.range[2] && v <= p.range[3] ? v : p.range[1]; }
    if (p.select) now[p.select[0]] = Object.hasOwn(p.select[2], d[p.select[0]] ?? '') ? d[p.select[0]] : p.select[1];
  }
  if (typeof s.n === 'string') state.name = s.n.slice(0, 40);
  if (HEX.test(s.a)) state.accent = s.a;
}
try {
  const link = new URLSearchParams(location.hash.slice(1)).get('setup');
  const saved = link || localStorage.getItem('pvp-setup');
  if (saved) unpack(saved);
} catch { /* a broken link or blocked storage starts with the default setup */ }

// ---- page ----
function partCard(p) {
  const box = el('input', { type: 'checkbox', id: 'p-' + p.id });
  box.onchange = () => { box.checked ? state.ids.add(p.id) : state.ids.delete(p.id); changed(); };
  const card = el('div', { className: 'part', id: 'card-' + p.id }, el('label', {}, box, el('b', { textContent: p.name }), el('span', { textContent: p.text })));
  if (p.note) card.append(el('p', { className: 'note', textContent: p.note }));
  if (p.ban) card.append(el('p', { className: 'ban', textContent: 'Check server rules' }));
  const opts = el('div', { className: 'opts' }), o = state.opt[p.id];
  if (p.color) {
    const i = el('input', { type: 'color', id: 'c-' + p.id });
    i.oninput = () => { o.color = i.value; changed(); };
    opts.append(el('label', {}, i, 'Color'));
  }
  if (p.range) {
    const [k, , min, max, a, b] = p.range, i = el('input', { type: 'range', min, max, id: 'r-' + p.id }), t = el('span', { id: 't-' + p.id });
    i.oninput = () => { o[k] = +i.value; t.textContent = `${a} ${o[k]}${b}`; changed(); };
    opts.append(el('label', {}, t, i));
  }
  if (p.select) {
    const [k, , list] = p.select, i = el('select', { id: 's-' + p.id, ariaLabel: p.name });
    for (const [v, t] of Object.entries(list)) i.append(el('option', { value: v, textContent: t }));
    i.onchange = () => { o[k] = i.value; changed(); };
    opts.append(i);
  }
  if (opts.children.length) card.append(opts);
  return card;
}
for (const [id, name] of CATS) {
  const mine = PARTS.filter(p => p.cat === id), all = el('button', { type: 'button', id: 'all-' + id });
  all.onclick = () => { const off = mine.every(p => state.ids.has(p.id)); mine.forEach(p => off ? state.ids.delete(p.id) : state.ids.add(p.id)); changed(); };
  $('parts').append(el('section', { className: 'wrap cat' }, el('div', { className: 'cathead' }, el('h2', { textContent: name }), all), el('div', { className: 'list' }, ...mine.map(partCard))));
}
for (const p of PRESETS) {
  const b = el('button', { type: 'button', textContent: p.name, id: 'preset-' + p.id });
  b.onclick = () => { state.ids = new Set(p.ids); changed(); };
  $('presets').append(b);
}
for (const [id, name] of SCENES) {
  const b = el('button', { type: 'button', textContent: name, id: 'scene-' + id });
  b.onclick = () => { state.scene = id; changed(); };
  $('scenes').append(b);
}

const load = (() => {
  const seen = {};
  return n => seen[n] ??= fetch(`data/${n}.json`).then(r => { if (!r.ok) throw new Error('Could not load ' + n + '. Check your connection and try again.'); return r.json(); }).catch(e => { delete seen[n]; throw e; });
})();

let vanilla = false;
const show = () => draw($('view'), vanilla ? new Set() : state.ids, state.opt, state.scene, state.accent, load).catch(e => say(e.message, true));

function sync() {
  for (const p of PARTS) {
    const on = state.ids.has(p.id), o = state.opt[p.id];
    $('p-' + p.id).checked = on;
    $('card-' + p.id).classList.toggle('on', on);
    if (p.color) $('c-' + p.id).value = o.color;
    if (p.range) { $('r-' + p.id).value = o[p.range[0]]; $('t-' + p.id).textContent = `${p.range[4]} ${o[p.range[0]]}${p.range[5]}`; }
    if (p.select) $('s-' + p.id).value = o[p.select[0]];
  }
  for (const [id] of CATS) $('all-' + id).textContent = PARTS.filter(p => p.cat === id).every(p => state.ids.has(p.id)) ? 'Remove all' : 'Add all';
  for (const p of PRESETS) $('preset-' + p.id).ariaPressed = String(p.ids.length === state.ids.size && p.ids.every(i => state.ids.has(i)));
  for (const [id] of SCENES) $('scene-' + id).ariaPressed = String(id === state.scene);
  $('count').textContent = `${state.ids.size} ${state.ids.size === 1 ? 'part' : 'parts'}`;
  if ($('name').value !== state.name) $('name').value = state.name;
  $('accent').value = state.accent;
  show();
}
function changed() {
  sync();
  say('');
  try { localStorage.setItem('pvp-setup', pack()); } catch { /* storage is off */ }
}
function say(t, bad) { $('status').textContent = t; $('status').classList.toggle('bad', !!bad); }

$('name').oninput = () => { state.name = $('name').value; changed(); };
$('accent').oninput = () => { state.accent = $('accent').value; changed(); };
const hold = v => () => { vanilla = v; show(); };
$('compare').onpointerdown = hold(true);
for (const e of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) $('compare').addEventListener(e, hold(false));
$('compare').onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); hold(true)(); } };
$('compare').onkeyup = hold(false);

$('own').onchange = async () => {
  const f = $('own').files[0];
  own = null;
  if (!f) return;
  try {
    const r = await unzip(await f.arrayBuffer());
    own = r.files;
    $('ownnote').textContent = `${r.files.size} files from your pack go underneath.` + (r.dropped ? ` ${r.dropped} old shader files were left out, because they would break the pack on 1.21.11.` : '');
  } catch (e) { $('own').value = ''; $('ownnote').textContent = e.message; }
};
$('share').onclick = async () => {
  const url = location.href.split('#')[0] + '#setup=' + encodeURIComponent(pack());
  try { await navigator.clipboard.writeText(url); say('Link copied.'); } catch { history.replaceState(null, '', url); say('Copy the link from the address bar.'); }
};

// ---- canvas helpers the builder needs ----
const toPng = async c => new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer());
async function png(w, h, f) {
  const c = el('canvas', { width: w, height: h }), x = c.getContext('2d'), d = x.createImageData(w, h);
  for (let i = 0; i < w * h; i++) d.data.set(f(i % w, i / w | 0), i * 4);
  x.putImageData(d, 0, 0);
  return toPng(c);
}
// moves the packs' cyan to the chosen color, keeping each pixel's brightness and see-through level
async function recolor(raw, hex) {
  const img = await createImageBitmap(new Blob([raw], { type: 'image/png' })), to = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const c = el('canvas', { width: img.width, height: img.height }), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), a = d.data;
  let hit = false;
  for (let i = 0; i < a.length; i += 4) {
    const [r, g, b] = [a[i], a[i + 1], a[i + 2]], max = Math.max(r, g, b), sat = max ? (max - Math.min(r, g, b)) / max : 0;
    if (!a[i + 3] || sat < .3 || b < g || g < r + 25) continue;
    hit = true;
    for (let k = 0; k < 3; k++) a[i + k] = Math.round((to[k] * Math.min(1, sat / .75) + 255 * Math.max(0, 1 - sat / .75)) * max / 255);
  }
  if (!hit) return raw;
  x.putImageData(d, 0, 0);
  return toPng(c);
}
const icon = () => png(64, 64, (x, y) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(state.accent.slice(i, i + 2), 16)), px = x >> 2, py = y >> 2;
  const cross = (px === 7 || px === 8) !== (py === 7 || py === 8) && px > 1 && px < 14 && py > 1 && py < 14 && (Math.abs(px - 7.5) > 2 || Math.abs(py - 7.5) > 2);
  return cross ? [r, g, b, 255] : px === 0 || py === 0 || px === 15 || py === 15 ? [r >> 1, g >> 1, b >> 1, 255] : [11, 26, 32, 255];
});

$('get').onclick = async () => {
  if (!state.ids.size && !own) return say('Pick at least one part first.', true);
  $('get').disabled = true;
  try {
    say('Collecting parts…');
    const name = state.name.trim() || 'PvP pack';
    const files = await build([...state.ids], state.opt, { load, png, recolor }, { name, accent: state.accent, base: own, icon: await icon() });
    const blob = await zip(files, p => say(`Packing ${Math.round(p * 100)}%`));
    const a = el('a', { href: URL.createObjectURL(blob), download: (name.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'PvP pack') + ' 1.21.11.zip' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    say(`Done: ${files.size.toLocaleString('en')} files, ${(blob.size / 1048576).toFixed(1)} MB.`);
  } catch (e) { say(e.message, true); }
  $('get').disabled = false;
};
sync();
