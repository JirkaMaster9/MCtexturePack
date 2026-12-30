// Takes docs/pics/ID.webp (or ID-STYLE.webp) of every part from the 3D preview.
// usage: node tools/shots.cjs [ids]   (needs docs/ on localhost:8099)
const { chromium } = require('playwright'), { mkdirSync, writeFileSync, rmSync } = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../docs/pics'), only = process.argv[2]?.split(',');
const TIME = { slash: .2, crits: .42, critstyle: .42, boom: .5, explosions: .45, hitflash: .3, sky: 20, panorama: 2, confetti: 2.1, title: 31, particles: .2 };
const WITH = { sky: ['clouds'], orbs: ['clouds'], title: ['panorama'], darkgui: ['widgets', 'panorama'], widgets: ['panorama', 'title'], seagrass: ['water'] };
const PLACE = { crits: 'hit', critstyle: 'hit', slash: 'hit' }, SKIP = ['overlays', 'loading', 'glintcolor', 'season', 'crystalskin', 'living', 'xpbar', 'slotnumbers', 'grid']; // the others are photos from the game or need none
// part of the picture to enlarge: left, top, width (0 to 1)
const BAR = [.24, .5, .5], ZOOM = {
  hotbar: [.275, .71, .28], rgb: BAR, hearts: [.275, .71, .28], wither: BAR, lowstack: BAR, lowdur: BAR, cooldown: BAR, gapple: BAR, potions: BAR, attack: [.35, .35, .3], crosshair: [.4, .4, .2],
  count: [.28, .2, .5], eating: [.28, .2, .5], foebow: [.28, .15, .5], totemhand: [.35, .25, .45], blocking: [.25, .15, .5], hitflash: [.25, .12, .6], crits: [.2, .1, .6], critstyle: [.2, .1, .6], slash: [.2, .1, .6],
  pearlthrow: [.4, .1, .5], arrows: [.2, .1, .7], bow: [.5, .3, .5], mace: [.24, .2, .5], rocket: [.5, .3, .5], shieldcd: [0, .4, .6], shieldlow: [0, .4, .6], espplayers: [.15, .15, .65], espcrystals: [.15, .15, .65], espitems: [.1, .2, .65], mobwalls: [.15, .15, .65], loot: [.15, .3, .7],
  maceskin: [.5, .3, .5], axeskin: [.45, .2, .45], gappleskin: [.45, .2, .45], tooltips: [.24, .35, .5], foodicons: [.5, .78, .22], armoricons: [.275, .78, .22], slotglow: [.27, .55, .4],
  weaponfx: [.35, .35, .65], shieldfx: [.25, .15, .5], armorfx: [.2, 0, .7], glintcolor: [.2, 0, .7], blacknetherite: [.2, 0, .7], confetti: [.1, 0, .8], containers: [.2, .08, .6], widgets: [.2, .2, .6], darkgui: [.2, .08, .6], swordskin: [.35, .35, .65], pearlskin: [.4, .1, .5], totemskin: [.5, .3, .5], neonarmor: [.2, 0, .7], boom: [.4, .05, .6] };
// these show before and after, each a tall cut: left, top, width of the whole picture
const HALF = { calm: [.25, 0, .5], fire: [.25, 0, .5], smallshield: [0, 0, .5], smalltotem: [.5, 0, .5], smallitems: [.5, 0, .5], overlays: [0, 0, .5], explosions: [.5, 0, .5], glint: [.25, 0, .5], shadow: [.32, .3, .35], weather: [.45, 0, .5], clouds: [.1, 0, .5],
  nofog: [.25, 0, .5], spyglass: [.0, 0, .5], fullbright: [.1, 0, .5], ores: [.25, 0, .5], water: [.25, 0, .5], clearlava: [.25, 0, .5], leaves: [.25, 0, .5], lowgrass: [.25, 0, .5], glass: [.25, 0, .5], holes: [.25, 0, .5], portal: [.25, 0, .5],
  beams: [.25, 0, .5], seagrass: [.25, 0, .5], breaking: [.25, 0, .5], infested: [.25, 0, .5], traps: [.25, 0, .5], hazards: [.25, 0, .5], anchor: [.25, 0, .5], tnt: [.25, 0, .5], trapchest: [.25, 0, .5], darkblocks: [.25, 0, .5], thinweb: [.25, 0, .5], whitecrystal: [.25, 0, .5], crystals: [.25, 0, .5] };
(async () => {
  mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 2 }), seen = new Set();
  const say = t => { if (!seen.has(t)) { seen.add(t); console.log(t.slice(0, 900)); } };
  p.on('console', m => /GPU stall|swiftshader/i.test(m.text()) || say(m.text())); p.on('pageerror', e => say('ERR ' + e.stack));
  await p.goto('http://localhost:8099/');
  await p.waitForTimeout(3000);
  await p.addStyleTag({ content: '#view{position:fixed!important;left:0;top:0;width:960px!important;height:540px!important;z-index:9999;border:0!important;border-radius:0!important}' });
  const jobs = await p.evaluate(async () => {
    const [m, { PARTS }, { SHOWS, STYLED }] = await Promise.all([import('./preview.js'), import('./parts.js'), import('./shows.js')]), got = {};
    window.stage = m;
    window.load = n => got[n] ??= fetch(`data/${n}.json`).then(r => r.json());
    window.o = Object.fromEntries(PARTS.map(p => [p.id, { color: p.color, ...Object.fromEntries([p.range, p.select, p.select2].filter(Boolean).map(x => [x[0], x[1]])) }]));
    o.glintcolor.style = 'rainbow';
    window.cut = async (shots, cuts) => { // puts the cuts side by side in one 640x360 picture
      const c = document.createElement('canvas'), x = c.getContext('2d'), w = 640 / shots.length;
      c.width = 640; c.height = 360; x.imageSmoothingQuality = 'high';
      for (let i = 0; i < shots.length; i++) {
        const im = new Image(); im.src = 'data:image/png;base64,' + shots[i]; await im.decode();
        const [l, t, k] = cuts, W = im.width * k, H = W * 360 / w;
        x.drawImage(im, l * im.width, Math.min(t * im.height, im.height - H), W, H, i * w, 0, w, 360);
        if (shots.length > 1) { x.font = '700 24px "Pixelify Sans"'; x.fillStyle = 'rgba(0,0,0,.7)'; const s = i ? 'After' : 'Before', n = x.measureText(s).width; x.fillRect(i * w, 326, n + 20, 34); x.fillStyle = i ? '#40dcff' : '#fff'; x.fillText(s, i * w + 10, 351); }
      }
      if (shots.length > 1) { x.fillStyle = '#071216'; x.fillRect(318, 0, 4, 360); }
      return c.toDataURL('image/webp', .84).split(',')[1];
    };
    return PARTS.map(p => [p.id, SHOWS[p.id], STYLED.has(p.id) ? Object.keys(p.select[2]) : ['']]);
  });
  await p.evaluate(() => { o.panorama.style = 'blackhole'; });
  const shot = async (ids, scene, t) => {
    await p.evaluate(async ([ids, scene, t]) => { await stage.draw(new Set(ids), o, scene, '#40dcff', load); stage.freeze(t); }, [ids, scene, t]);
    return (await p.screenshot({ clip: { x: 0, y: 0, width: 960, height: 540 } })).toString('base64');
  };
  for (const [id, scene, styles] of jobs) for (const style of styles) {
    if (only && !only.includes(id) || scene === null || SKIP.includes(id)) continue;
    const t = TIME[id] ?? 1.3, more = WITH[id] || [], at = PLACE[id] || scene || 'fight', shots = [];
    if (style) await p.evaluate(([id, style]) => { const k = id === 'crosshair' ? 'shape' : 'style'; (window.first ??= {})[id] ??= o[id][k]; o[id][k] = style; }, [id, style]);
    if (HALF[id]) shots.push(await shot(more, at, t));
    shots.push(await shot([id, ...more], at, t));
    writeFileSync(`${OUT}/${id}${style && '-' + style}.webp`, Buffer.from(await p.evaluate(([s, c]) => cut(s, c), [shots, HALF[id] || ZOOM[id] || [0, 0, 1]]), 'base64'));
    if (style) await p.evaluate(id => { o[id][id === 'crosshair' ? 'shape' : 'style'] = first[id]; }, id); // other pictures use the first choice
  }
  await b.close();
})().catch(e => { console.log(e.message); process.exit(1); });
