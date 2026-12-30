import { CATS, ICONS, PARTS, PRESETS } from './parts.js';
import { build, zip, unzip } from './builder.js';
import { SHOWS, STYLED } from './shows.js';
const V = new URL(import.meta.url).search; // ?v=... from index.html, written by tools/stamp.mjs

const BIG = new Set(['gui', 'look', 'hvh']), NOPIC = new Set(['sounds', 'crumbs', 'particles', 'blockparticles', 'hook', 'overlays', 'hitsound', 'ping', 'smallxp', 'elytrabright', 'foespear', 'alarms', 'fireworks']);

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const byId = Object.fromEntries(PARTS.map(p => [p.id, p]));
const SCENES = [['fight', 'Fight'], ['blocking', 'Enemy blocks'], ['eating', 'Enemy eats'], ['shield', 'Shield disabled'], ['low', 'Almost dead'], ['blocks', 'Blocks'], ['walls', 'Behind a wall'], ['night', 'Night'], ['look', 'Sky'], ['gear', 'Gear'], ['menu', 'Title screen'], ['inventory', 'Inventory']];
const HEX = /^#[0-9a-f]{6}$/i;

const state = { ids: new Set(PRESETS[0].ids), opt: {}, scene: 'fight', name: 'Edge PvP', accent: '#40dcff' };
for (const p of PARTS) state.opt[p.id] = { color: p.color, ...(p.range && { [p.range[0]]: p.range[1] }), ...(p.select && { [p.select[0]]: p.select[1] }), ...(p.select2 && { [p.select2[0]]: p.select2[1] }) };
let own = null;

// ---- saved setups: the same text goes in localStorage and in shared links ----
function pack() {
  const o = {};
  for (const p of PARTS) {
    const now = state.opt[p.id], d = {};
    if (p.color && now.color !== p.color) d.color = now.color;
    for (const x of [p.range, p.select, p.select2]) if (x && now[x[0]] !== x[1]) d[x[0]] = now[x[0]];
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
    for (const x of [p.select, p.select2]) if (x) now[x[0]] = Object.hasOwn(x[2], d[x[0]] ?? '') ? d[x[0]] : x[1];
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
const picture = (p, v = state.opt[p.id][p.select?.[0]]) => `pics/${p.id}${STYLED.has(p.id) ? '-' + v : ''}.webp${V}`;
const shot = (p, lazy) => el('img', { ...(lazy && { loading: 'lazy' }), alt: '', width: 640, height: 360, src: picture(p) });
document.documentElement.style.setProperty('--icons', `url("${new URL('icons.png' + V, document.baseURI)}")`);
const pic = p => { const i = el('i', { className: 'pic' }); i.style.backgroundPositionX = `${ICONS.indexOf(p) / (ICONS.length - 1) * 100}%`; return i; };

// a button that opens a list right below it (or above it when there is no room)
const menus = new Set();
function menu(id, items, name, pick) {
  const text = el('span'), top = el('button', { type: 'button', className: 'drop', id, ariaExpanded: 'false' }, text), list = el('div', { className: 'list', hidden: true, role: 'group', ariaLabel: name });
  const box = el('div', { className: 'menu' }, top, list);
  const shut = back => { if (list.hidden) return; list.hidden = true; top.ariaExpanded = 'false'; if (back) top.focus(); };
  const rows = items.map(([v, t]) => { const b = el('button', { type: 'button', value: v, textContent: t }); b.onclick = () => { shut(true); pick(v); }; return b; });
  list.append(...rows);
  top.onclick = () => {
    if (!list.hidden) return shut();
    for (const m of menus) m.shut();
    list.hidden = false; top.ariaExpanded = 'true'; list.className = rows.length > 9 ? 'list many' : 'list';
    const a = top.getBoundingClientRect(), h = list.offsetHeight;
    if (a.bottom + h + 80 > innerHeight && a.top > h) list.classList.add('up');
  };
  box.onkeydown = e => {
    if (e.key === 'Escape' && !list.hidden) { e.preventDefault(); e.stopPropagation(); shut(true); }
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) { e.preventDefault(); if (list.hidden) top.click(); const i = rows.indexOf(document.activeElement); rows[i < 0 ? Math.max(0, rows.findIndex(b => b.ariaPressed === 'true')) : (i + step + rows.length) % rows.length].focus(); }
  };
  const m = { box, shut, set(v, other = '') { text.textContent = (items.find(i => i[0] === v)?.[1]) ?? other; for (const b of rows) b.ariaPressed = String(b.value === v); } };
  menus.add(m);
  return m;
}
document.addEventListener('pointerdown', e => { for (const m of menus) if (!m.box.contains(e.target)) m.shut(); });

function settings(p) {
  const opts = el('div', { className: 'opts' }), o = state.opt[p.id], use = () => { state.ids.add(p.id); changed(); };
  if (p.color) {
    const i = el('input', { type: 'color', id: 'c-' + p.id, value: o.color });
    i.oninput = () => { o.color = i.value; use(); };
    opts.append(el('label', {}, i, 'Color'));
  }
  if (p.range) {
    const [k, , min, max, a, b] = p.range, i = el('input', { type: 'range', min, max, value: o[k], id: 'r-' + p.id }), t = el('span', { textContent: `${a} ${o[k]}${b}` });
    i.oninput = () => { o[k] = +i.value; t.textContent = `${a} ${o[k]}${b}`; use(); };
    opts.append(el('label', {}, t, i));
  }
  for (const x of [p.select, p.select2]) if (x) {
    const [k, , list] = x;
    if (x === p.select && STYLED.has(p.id)) { // one picture for each style
      const all = Object.entries(list).map(([v, t]) => {
        const b = el('button', { type: 'button', value: v, ariaPressed: String(o[k] === v) }, el('img', { src: picture(p, v), alt: '', loading: 'lazy', width: 640, height: 360 }), el('span', { textContent: t }));
        b.onclick = () => { o[k] = v; for (const c of all) c.ariaPressed = String(c === b); use(); b.dispatchEvent(new Event('input', { bubbles: true })); };
        return b;
      });
      opts.append(el('div', { className: 'styles', id: 's-' + p.id, role: 'group', ariaLabel: 'Style' }, ...all));
      continue;
    }
    const m = menu('s-' + p.id + (x === p.select2 ? '2' : ''), Object.entries(list), p.name, v => { o[k] = v; m.set(v); use(); });
    m.set(o[k]);
    m.inDrop = true;
    opts.append(m.box);
  }
  return opts;
}
// The settings of one part open below its row of tiles, one part at a time.
let dropped = null; // { p, box }
function closeDrop(back) {
  if (!dropped) return;
  const more = $('more-' + dropped.p.id);
  dropped.box.remove(); dropped = null;
  for (const m of menus) if (m.inDrop) menus.delete(m);
  more.ariaExpanded = 'false'; more.parentElement.classList.remove('open');
  if (back) more.focus();
}
function placeDrop() { // after the last tile of the row, with the arrow at its tile
  if (!dropped) return;
  const t = $('card-' + dropped.p.id), row = [...t.parentElement.querySelectorAll('.tile:not([hidden])')].filter(x => x.offsetTop === t.offsetTop);
  row.at(-1).after(dropped.box);
  dropped.box.style.setProperty('--at', `${t.offsetLeft - t.parentElement.offsetLeft + t.offsetWidth / 2}px`);
}
function toggleDrop(p) {
  const more = $('more-' + p.id), y = more.getBoundingClientRect().top, again = dropped?.p === p;
  closeDrop();
  if (!again) {
    const opts = settings(p), warning = CATS.find(c => c[0] === p.cat)[2], grid = opts.querySelector('.styles');
    for (const [name, file] of { hitsound: [['Listen', 'hit']], alarms: [['Totem', 'pop'], ['Shield', 'break'], ['Pearl', 'pearl']] }[p.id] || []) {
      const hear = el('button', { type: 'button', textContent: '▶ ' + name });
      hear.onclick = async () => { try { await new Audio((await load(p.id))[`@${state.opt[p.id].style}/sounds/pvp/${file}.ogg`].replace('b64:', 'data:audio/ogg;base64,')).play(); } catch { hear.textContent = 'This browser cannot play it'; } };
      opts.append(hear);
    }
    const about = el('div', { className: 'about' }, el('h3', { textContent: p.name }), el('p', { textContent: p.text }),
      ...(p.note ? [el('p', { className: 'small', textContent: p.note })] : []), ...(warning ? [el('p', { className: 'warn', textContent: warning })] : []), ...(opts.children.length > (grid ? 1 : 0) ? [opts] : []));
    const box = el('div', { className: 'under', id: 'info', role: 'group', ariaLabel: p.name }, ...(grid ? [] : [el('div', { className: 'shot' }, NOPIC.has(p.id) ? pic(p) : shot(p))]), about, ...(grid ? [grid] : []));
    box.classList.toggle('styled', !!grid);
    box.onkeydown = e => { if (e.key === 'Escape') closeDrop(true); };
    box.onpointerenter = e => { if (e.pointerType === 'mouse') look(p); };
    box.onpointerleave = e => { if (e.pointerType === 'mouse') look(null); };
    dropped = { p, box };
    placeDrop();
    more.ariaExpanded = 'true'; more.parentElement.classList.add('open');
  }
  scrollBy(0, more.getBoundingClientRect().top - y); // the button stays under the pointer
  if (dropped) dropped.box.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
addEventListener('resize', placeDrop);

let hover = null;
function look(p) {
  hover = p;
  $('hint').replaceChildren(...(p ? [el('b', { textContent: p.name }), ' ' + p.text + (SHOWS[p.id] === null ? ' You will see this one in the game, not in the preview.' : '')] : [state.ids.size ? 'Point at a part to see what it does. Drag the picture to look around.' : 'Pick a part to start.']));
  show();
}
function tile(p) {
  const box = el('input', { type: 'checkbox', id: 'p-' + p.id });
  box.onchange = () => { box.checked ? state.ids.add(p.id) : state.ids.delete(p.id); changed(); };
  box.onfocus = () => look(p);
  const more = el('button', { type: 'button', className: 'more drop', id: 'more-' + p.id, ariaExpanded: 'false', textContent: p.color || p.range || p.select ? 'Settings' : 'Info', ariaLabel: `${p.color || p.range || p.select ? 'Settings' : 'Info'} for ${p.name}` });
  more.onclick = () => toggleDrop(p);
  const big = BIG.has(p.cat), t = el('div', { className: big ? 'tile big' : 'tile', id: 'card-' + p.id }, el('label', {}, box, big ? shot(p, true) : pic(p), el('span', { textContent: p.name })), more);
  t.onpointerenter = e => { if (e.pointerType === 'mouse') look(p); };
  t.onpointerleave = e => { if (e.pointerType === 'mouse') look(null); };
  return t;
}
for (const [id, name, warning] of CATS) {
  const mine = PARTS.filter(p => p.cat === id), all = el('button', { type: 'button', id: 'all-' + id });
  all.onclick = () => { const off = mine.every(p => state.ids.has(p.id)); mine.forEach(p => off ? state.ids.delete(p.id) : state.ids.add(p.id)); changed(); };
  const d = el('details', { className: 'cat', id: 'cat-' + id, open: id === CATS[0][0] },
    el('summary', {}, el('h2', { textContent: name }), el('span', { id: 'n-' + id })), el('div', { className: 'inside' }, ...(warning ? [el('p', { className: 'warn', textContent: warning })] : []), el('div', { className: BIG.has(id) ? 'tiles wide' : 'tiles' }, ...mine.map(tile)), all));
  $('parts').append(d);
}
const setups = menu('setups', PRESETS.map(p => [p.id, p.name]), 'Ready setups', v => { state.ids = new Set(PRESETS.find(p => p.id === v).ids); changed(); });
$('presets').append(setups.box);
const scenes = menu('situation', SCENES, 'Preview situation', v => { state.scene = v; changed(); });
$('scenes').append(scenes.box);
let before = null; // which categories were open before searching
$('find').oninput = () => {
  const q = $('find').value.trim().toLowerCase(), cats = [...document.querySelectorAll('.cat')];
  if (q && !before) before = cats.map(c => c.open);
  closeDrop();
  let any = false;
  for (const p of PARTS) $('card-' + p.id).hidden = !!q && !(p.name + ' ' + p.text).toLowerCase().includes(q);
  cats.forEach((c, i) => {
    const hit = !!c.querySelector('.tile:not([hidden])');
    any ||= hit;
    c.hidden = !hit;
    c.open = q ? hit : before ? before[i] : c.open;
  });
  if (!q) before = null;
  $('nothing').hidden = any;
};

const load = (() => {
  const seen = {};
  return n => seen[n] ??= fetch(`data/${n}.json${V}`).then(r => { if (!r.ok) throw new Error('Could not load ' + n + '. Check your connection and try again.'); return r.json(); }).catch(e => { delete seen[n]; throw e; });
})();

let vanilla = false, busy = false;
// the 3D part loads after the page, so picking parts never waits for it
const stage = import('./preview.js').then(async m => { await m.start($('view'), load); return m; });
stage.catch(e => { console.warn(e); $('view').classList.add('off'); });
const show = () => stage.then(m => m.draw(vanilla ? new Set() : hover ? new Set([...state.ids, hover.id]) : state.ids, state.opt, hover && SHOWS[hover.id] || state.scene, state.accent, load).catch(e => say(e.message, true)), () => {});
$('big').onclick = () => { $('bigbox').prepend($('stage')); $('bigbox').showModal(); };
$('bigbox').onclose = () => $('stagehome').after($('stage'));
$('bigbox').onclick = e => { if (e.target === $('bigbox') || e.target.id === 'small') $('bigbox').close(); };

function sync() {
  for (const p of PARTS) {
    const on = state.ids.has(p.id);
    $('p-' + p.id).checked = on;
    $('card-' + p.id).classList.toggle('on', on);
    if (STYLED.has(p.id)) { const i = $('card-' + p.id).querySelector('img'), src = picture(p); if (i && i.getAttribute('src') !== src) i.src = src; }
  }
  for (const [id] of CATS) {
    const mine = PARTS.filter(p => p.cat === id), n = mine.filter(p => state.ids.has(p.id)).length;
    $('all-' + id).textContent = n === mine.length ? 'Remove all' : 'Add all';
    $('n-' + id).textContent = `${n} of ${mine.length}`;
  }
  setups.set(PRESETS.find(p => p.ids.length === state.ids.size && p.ids.every(i => state.ids.has(i)))?.id, 'My own mix');
  scenes.set(state.scene);
  $('picked').replaceChildren(...CATS.flatMap(([id, name]) => {
    const mine = PARTS.filter(p => p.cat === id && state.ids.has(p.id));
    return mine.length ? [el('h3', { textContent: name }), ...mine.map(p => {
      const b = el('button', { type: 'button', textContent: p.name, title: 'Remove', ariaLabel: `Remove ${p.name}` });
      b.onclick = () => { state.ids.delete(p.id); changed(); };
      return b;
    })] : [];
  }));
  $('count').textContent = `${state.ids.size} ${state.ids.size === 1 ? 'part' : 'parts'} selected`;
  $('get').disabled = busy || (!state.ids.size && !own);
  if ($('name').value !== state.name) $('name').value = state.name;
  $('accent').value = state.accent;
  look(hover);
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

async function open(f) {
  if (!f) return;
  closeDrop();
  own = null;
  try {
    const r = await unzip(await f.arrayBuffer());
    if (r.setup) {
      unpack(r.setup);
      $('ownnote').textContent = 'Opened a pack you made here. Change what you like and download it again.';
    } else {
      own = r.files;
      $('ownnote').textContent = `${f.name}: ${r.files.size} files go under your chosen parts.` + (r.dropped ? ` ${r.dropped} old shader files were left out, because they would break the pack on 1.21.11.` : '');
    }
  } catch (e) { $('ownnote').textContent = e.message; }
  $('own').value = '';
  $('unown').hidden = !own;
  changed();
}
$('own').onchange = () => open($('own').files[0]);
$('unown').onclick = () => { own = null; $('unown').hidden = true; $('ownnote').textContent = ''; changed(); };
addEventListener('dragover', e => { e.preventDefault(); $('drop').classList.add('over'); });
addEventListener('dragleave', e => { if (!e.relatedTarget) $('drop').classList.remove('over'); });
addEventListener('drop', e => { e.preventDefault(); $('drop').classList.remove('over'); open(e.dataTransfer.files[0]); });
$('install').onclick = () => $('how').showModal();
$('how').onclick = e => { if (e.target === $('how') || e.target.tagName === 'BUTTON') $('how').close(); };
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
const icon = () => png(64, 64, (x, y) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(state.accent.slice(i, i + 2), 16)), px = x >> 2, py = y >> 2;
  const cross = (px === 7 || px === 8) !== (py === 7 || py === 8) && px > 1 && px < 14 && py > 1 && py < 14 && (Math.abs(px - 7.5) > 2 || Math.abs(py - 7.5) > 2);
  return cross ? [r, g, b, 255] : px === 0 || py === 0 || px === 15 || py === 15 ? [r >> 1, g >> 1, b >> 1, 255] : [11, 26, 32, 255];
});

$('get').onclick = async () => {
  busy = $('get').disabled = true;
  try {
    say('Collecting parts…');
    const name = state.name.trim() || 'PvP pack';
    const files = await build([...state.ids], state.opt, { load, png }, { name, accent: state.accent, base: own, icon: await icon(), setup: pack() });
    const blob = await zip(files, p => say(`Packing ${Math.round(p * 100)}%`));
    const a = el('a', { href: URL.createObjectURL(blob), download: (name.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'PvP pack') + ' 1.21.11.zip' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    say(`Done: ${files.size.toLocaleString('en')} files, ${(blob.size / 1048576).toFixed(1)} MB.`);
  } catch (e) { say(e.message, true); }
  busy = $('get').disabled = false;
};
sync();
