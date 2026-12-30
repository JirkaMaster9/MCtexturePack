// Builds packs in Node and checks every model, texture and shader reference against the vanilla jar's file list.
// usage: node tools/check.mjs VANILLA_LIST.json [OUT_DIR]   (the list is written by build_parts.py)
import fs from 'node:fs';
import zlib from 'node:zlib';
import { build, zip, unzip } from '../docs/builder.js';
import { version } from './stamp.mjs';
import { ICONS, PARTS, PRESETS } from '../docs/parts.js';
const van = new Set(JSON.parse(fs.readFileSync(process.argv[2])));
const here = new URL('../docs/data/', import.meta.url);
const png = (w, h, f) => {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw.set(f(x, y), y * (w * 4 + 1) + 1 + x * 4);
  const ch = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(8 + b.length); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(zlib.crc32(b), 4 + b.length); return o; };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
  return new Uint8Array(Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), ch('IHDR', ih), ch('IDAT', zlib.deflateSync(raw)), ch('IEND', Buffer.alloc(0))]));
};
const env = { load: async n => JSON.parse(fs.readFileSync(new URL(n + '.json', here))), png };
export const defaults = () => Object.fromEntries(PARTS.map(p => [p.id, { color: p.color, ...(p.range && { [p.range[0]]: p.range[1] }), ...(p.select && { [p.select[0]]: p.select[1] }), ...(p.select2 && { [p.select2[0]]: p.select2[1] }) }]));
const loc = s => s.replace('minecraft:', '');
let bad = 0;
function check(name, pack) {
  const has = p => pack.has('assets/minecraft/' + p) || van.has(p), errs = new Set();
  for (const [p, raw] of pack) {
    if (!p.endsWith('.json') || p.endsWith('sounds.json')) continue;
    if (p.includes('/lang/')) continue;
    const walk = (o, key) => {
      if (Array.isArray(o)) return o.forEach(x => walk(x, key));
      if (o && typeof o === 'object') return Object.entries(o).forEach(([k, v]) => walk(v, k));
      if (typeof o !== 'string') return;
      if ((key === 'model' || key === 'base' || key === 'parent') && !o.includes('builtin/') && !has(`models/${loc(o)}.json`)) errs.add(`${p} -> model ${o}`);
    };
    const j = JSON.parse(Buffer.from(raw));
    walk(j);
    if (p.includes('/models/')) for (const t of Object.values(j.textures || {})) if (!t.startsWith('#') && !has(`textures/${loc(t)}.png`)) errs.add(`${p} -> texture ${t}`);
  }
  for (const p of pack.keys()) if (p.includes('/shaders/') && !van.has(p.slice(17))) errs.add('unknown shader ' + p);
  bad += errs.size;
  console.log(name.padEnd(16), String(pack.size).padStart(6), 'files', errs.size ? [...errs].slice(0, 8) : 'ok');
}
const info = { name: 'Edge PvP', accent: '#40dcff' };
for (const p of PARTS) {
  check(p.id, await build([p.id], defaults(), env, info));
  for (const x of [p.select, p.select2]) if (x) for (const v of Object.keys(x[2])) {
    const opt = defaults(); opt[p.id][x[0]] = v; if (p.color) opt[p.id].color = '#ff8020';
    check(`${p.id} ${v}`, await build([p.id], opt, env, { ...info, accent: '#ff2060' }));
  }
}
const save = process.argv[3];
for (const p of [...PRESETS, { id: 'all', ids: PARTS.map(x => x.id) }]) {
  const opt = defaults();
  if (p.id === 'all') opt.count.set = 'all';
  const pack = await build(p.ids, opt, env, info);
  check('preset ' + p.id, pack);
  const z = Buffer.from(await (await zip(pack)).arrayBuffer());
  if (p.ids.length) {
    const back = await unzip(z.buffer.slice(z.byteOffset, z.byteOffset + z.length));
    const same = [...back.files].every(([k, v]) => Buffer.compare(Buffer.from(v), Buffer.from(pack.get(k))) === 0) && back.files.size === pack.size - 1;
    if (!same) { bad++; console.log('zip round trip differs'); }
  }
  if (save) fs.writeFileSync(`${save}/${p.id}.zip`, z);
}
const wide = fs.readFileSync(new URL('../docs/icons.png', import.meta.url)).readUInt32BE(16);
if (wide !== ICONS.length * 32) { bad++; console.log(`icons.png holds ${wide / 32} pictures for ${ICONS.length} parts, run tools/build_icons.py`); }
if (!fs.readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8').includes('?v=' + version())) { bad++; console.log('the site has a new version, run tools/stamp.mjs'); }
process.exit(bad ? 1 : 0);
