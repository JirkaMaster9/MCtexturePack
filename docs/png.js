// Reads and writes PNG pixels exactly. A canvas would lose the color of nearly see-through pixels, and some of those are marks for the shaders.
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n; });
const crc = b => { let c = ~0; for (const x of b) c = TABLE[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
const run = async (b, s) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());

export async function decode(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), parts = [];
  let w, h, bits, type, pal, clear;
  for (let p = 8; p < b.length;) {
    const n = v.getUint32(p), k = String.fromCharCode(...b.subarray(p + 4, p + 8)), d = b.subarray(p + 8, p + 8 + n);
    if (k === 'IHDR') { w = v.getUint32(p + 8); h = v.getUint32(p + 12); [bits, type] = [d[8], d[9]]; if (d[12] || bits > 8) throw new Error('This kind of PNG is not supported.'); }
    if (k === 'PLTE') pal = d; if (k === 'tRNS') clear = d; if (k === 'IDAT') parts.push(d);
    p += 12 + n;
  }
  const ch = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type], raw = await run(new Blob(parts), new DecompressionStream('deflate')), row = Math.ceil(w * ch * bits / 8), step = Math.max(1, ch * bits >> 3), data = new Uint8Array(w * h * 4);
  let last = new Uint8Array(row);
  for (let y = 0, at = 0; y < h; y++) {
    const f = raw[at++], l = raw.slice(at, at += row);
    for (let i = 0; i < row; i++) {
      const a = i >= step ? l[i - step] : 0, u = last[i], c = i >= step ? last[i - step] : 0;
      if (f === 1) l[i] += a; else if (f === 2) l[i] += u; else if (f === 3) l[i] += a + u >> 1;
      else if (f === 4) { const q = a + u - c, A = Math.abs(q - a), B = Math.abs(q - u), C = Math.abs(q - c); l[i] += A <= B && A <= C ? a : B <= C ? u : c; }
    }
    last = l;
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4, s = i => bits === 8 ? l[x * ch + i] : l[x * bits >> 3] >> 8 - bits - (x * bits & 7) & (1 << bits) - 1;
      if (type === 3) { const i = s(0); data.set([pal[i * 3], pal[i * 3 + 1], pal[i * 3 + 2], clear?.[i] ?? 255], o); }
      else if (ch < 3) { const g = s(0) * (bits < 8 ? 255 / ((1 << bits) - 1) : 1); data.set([g, g, g, ch === 2 ? s(1) : clear && clear[1] === s(0) ? 0 : 255], o); }
      else data.set([s(0), s(1), s(2), ch === 4 ? s(3) : clear && clear[1] === s(0) && clear[3] === s(1) && clear[5] === s(2) ? 0 : 255], o);
    }
  }
  return { w, h, data };
}
export async function encode({ w, h, data }) {
  const raw = new Uint8Array((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) raw.set(data.subarray(y * w * 4, (y + 1) * w * 4), y * (w * 4 + 1) + 1);
  const chunk = (k, d) => { const o = new Uint8Array(12 + d.length), v = new DataView(o.buffer); v.setUint32(0, d.length); for (let i = 0; i < 4; i++) o[4 + i] = k.charCodeAt(i); o.set(d, 8); v.setUint32(8 + d.length, crc(o.subarray(4, 8 + d.length))); return o; };
  const head = new Uint8Array(13), v = new DataView(head.buffer); v.setUint32(0, w); v.setUint32(4, h); head.set([8, 6], 8);
  const all = [Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10), chunk('IHDR', head), chunk('IDAT', await run(raw, new CompressionStream('deflate'))), chunk('IEND', new Uint8Array())];
  return new Uint8Array(await new Blob(all).arrayBuffer());
}
/** f(r, g, b, a, x, y) gives the new pixel or nothing to keep it. Unchanged pictures come back as they were. */
export async function pixels(raw, f) {
  const im = await decode(raw);
  let hit = false;
  for (let i = 0, d = im.data; i < d.length; i += 4) {
    if (!d[i + 3] || d[i + 3] === 2) continue; // empty, or a mark for the shaders
    const n = f(d[i], d[i + 1], d[i + 2], d[i + 3], i / 4 % im.w, i / 4 / im.w | 0);
    if (n) { hit = true; for (let k = 0; k < n.length; k++) d[i + k] = Math.max(0, Math.min(255, Math.round(n[k]))); }
  }
  return hit ? encode(im) : raw;
}
/** Moves cyan to the chosen color, keeping each pixel's brightness and see-through level. */
export const recolor = (raw, hex) => {
  const to = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  return pixels(raw, (r, g, b) => {
    const max = Math.max(r, g, b), sat = max ? (max - Math.min(r, g, b)) / max : 0;
    if (sat < .3 || b < g || g < r + 25) return;
    return to.map(c => (c * Math.min(1, sat / .75) + 255 * Math.max(0, 1 - sat / .75)) * max / 255);
  });
};

// ---- looks for the dark interface: the grey panels become one of these ----
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), s = v => v * v * (3 - 2 * v), u = s(x - i), v = s(y - j); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
const mix = (m, add = [0, 0, 0]) => v => m.map((k, i) => v * k + add[i]);
const TINT = {
  black: mix([.45, .45, .5]), purple: mix([1.15, .72, 1.75], [5, 0, 12]), crimson: mix([1.75, .6, .68], [10, 0, 2]), ocean: mix([.55, 1.05, 1.65], [0, 5, 14]), forest: mix([.65, 1.35, .75], [0, 7, 2]),
  gold: v => v > 44 ? [v * 2.9 + 20, v * 2.2 + 8, v * .7] : [v * .75, v * .68, v * .55], rose: mix([2.1, 1.15, 1.6], [26, 6, 18]),
  galaxy: (v, x, y) => { const n = noise(x / 22, y / 22) * .6 + noise(x / 9, y / 9) * .4, m = noise(x / 30 + 9, y / 30 + 4), k = v > 44 ? .5 : v < 14 ? .35 : 1, s = hash(x, y) > .985 && v > 14 && v < 44 ? 130 : 0; return [v * .7 + k * 85 * n * n + s, v * .55 + k * 20 * m + s, v + k * (60 * n + 45 * m) + s]; },
};
export const TINTS = Object.keys(TINT);
export const tint = (raw, style) => TINT[style] ? pixels(raw, (r, g, b, a, x, y) => Math.max(r, g, b) - Math.min(r, g, b) < 24 && r < 100 ? TINT[style]((r + g + b) / 3, x, y) : undefined) : raw;
/** Other kinds of glass for the see-through interface. */
export const glass = (raw, style, hex) => {
  const to = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  return pixels(raw, (r, g, b, a) => a > 250 ? undefined : style === 'clear' ? [r, g, b, a * .5] : style === 'smoke' ? [r * .6, g * .6, b * .6, Math.min(240, a * 1.45 + 20)] : style === 'color' ? [...[r, g, b].map((c, i) => c * .55 + 95 * to[i]), a] : undefined);
};
/** Puts a mark for the shaders in the first pixel. */
export async function stamp(raw, px) { const im = await decode(raw); im.data.set(px); return encode(im); }
/** Writes 1 to 9 in the corner of the nine slots of a hotbar of any size. */
export async function numbers(raw) {
  const im = await decode(raw), s = im.w / 182, N = ['010110010010111', '110001010100111', '110001010001110', '101101111001001', '111100110001110', '011100110101010', '111001010010010', '010101010101010', '010101011001110'];
  const dot = (x, y, c) => { for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) im.data.set(c, ((y * s + j) * im.w + x * s + i) * 4); };
  N.forEach((bits, n) => {
    for (let y = -1; y < 6; y++) for (let x = -1; x < 4; x++) dot(3 + n * 20 + x, 3 + y, [0, 0, 0, 170]);
    for (let i = 0; i < 15; i++) if (bits[i] === '1') dot(3 + n * 20 + i % 3, 3 + (i / 3 | 0), [255, 255, 255, 255]);
  });
  return encode(im);
}
