// the situation that shows a part best; null: only seen in the game
export const SHOWS = { shieldcd: 'shield', cooldown: 'shield', shieldlow: 'low', lowdur: 'low', lowstack: 'low', fire: 'low', containers: 'inventory', widgets: 'inventory',
  blocking: 'blocking', eating: 'eating', count: 'eating', hitflash: 'hit', crits: 'fight', attack: 'fight', explosions: 'fight', crystals: 'crystal', mobwalls: 'walls', fullbright: 'night', glint: 'blocking',
  nofog: 'fog', spyglass: 'scope', smalltotem: 'totem', weather: 'look', bow: 'bow', mace: 'mace', arrows: 'arrows', wither: 'wither', traps: 'web', anchor: 'anchor', hazards: 'web', ores: 'ore', water: 'water',
  clearlava: 'lava', leaves: 'leaves', lowgrass: 'grass', glass: 'glass', holes: 'safe', tnt: 'tnt', portal: 'portal', beams: 'beam',
  foebow: 'foebow', totemhand: 'foetotem', pearlthrow: 'pearl', loot: 'loot', rocket: 'rocket', trapchest: 'chest', infested: 'infested', seagrass: 'water', breaking: 'crack',
  clouds: 'look', sounds: null, crumbs: null, particles: null, blockparticles: null, hook: null, loading: null,
  panorama: 'menu', title: 'menu', sky: 'look', orbs: 'look', armorfx: 'gear', weaponfx: 'gear', shieldfx: 'blocking', glintcolor: 'gear', blacknetherite: 'gear', slash: 'fight', boom: 'fight', critstyle: 'fight', rgb: 'fight', hearts: 'fight',
  confetti: 'pop', outline: 'aim', firecolor: 'low', shiny: 'shiny', darkblocks: 'safe', whitecrystal: 'crystal', darkgui: 'inventory', espplayers: 'walls', espcrystals: 'walls', espitems: 'walls', xray: 'blocks' };
// these have one picture per style: pics/ID-STYLE.webp
export const STYLED = new Set(['sky', 'panorama', 'armorfx', 'weaponfx', 'shieldfx', 'critstyle']);
