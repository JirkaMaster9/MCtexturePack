// The list of parts shown on the site. Every id has a file in data/ or is generated in builder.js.
// note: shown under the part.
export const CATS = [
  ['fight', 'Fight information'],
  ['view', 'Clear view'],
  ['world', 'Blocks and traps'],
  ['gui', 'Interface'],
  ['menu', 'Title screen'],
];

export const PARTS = [
  { id: 'shieldcd', cat: 'fight', name: 'Shield disabled color', text: 'Your shield turns this color while an axe hit has it on cooldown.', color: '#1f5bff', note: 'Shows on your own shield. The game never tells you when an enemy shield is on cooldown.' },
  { id: 'shieldlow', cat: 'fight', name: 'Shield almost broken', text: 'The shield turns this color in its last 15% of durability.', color: '#ff2020' },
  { id: 'blocking', cat: 'fight', name: 'Enemy blocking', text: 'A shield lights up in this color while another player is holding it up, so you know when to swing the axe.', color: '#38e06a' },
  { id: 'eating', cat: 'fight', name: 'Enemy eating', text: 'Food and golden apples are tinted this color while another player is eating them.', color: '#ff3030' },
  { id: 'count', cat: 'fight', name: 'Item counter', text: 'Shows the stack size on items that players hold, so you can see how many pearls or golden apples an enemy has left.', select: ['set', 'pvp', { pvp: 'PvP items, small pack', all: 'Every item, about 30,000 extra files' }] },
  { id: 'lowstack', cat: 'fight', name: 'Running out warning', text: 'Golden apples, pearls, food, arrows and similar items turn this color in your hotbar when the stack gets small.', color: '#ff4646', range: ['at', 4, 1, 16, 'Warn at', ' left'] },
  { id: 'lowdur', cat: 'fight', name: 'Low durability warning', text: 'Weapons, armor, elytra, bow and crossbow turn this color when they are close to breaking.', color: '#ff4646', range: ['at', 15, 5, 40, 'Warn at the last', '%'] },
  { id: 'cooldown', cat: 'fight', name: 'Pearl and wind charge cooldown', text: 'Pearls, wind charges and chorus fruit are tinted until you can use them again.', color: '#7a7a8c' },
  { id: 'hitflash', cat: 'fight', name: 'Hit flash', text: 'Players and mobs flash in this color when they take damage, bright even at night.', note: 'Armor itself does not flash on 1.21.11, only the body and head under it.', color: '#ff0000', range: ['at', 75, 30, 100, 'Strength', '%'] },
  { id: 'attack', cat: 'fight', name: 'Attack cooldown colors', text: 'The attack indicator is cyan while charging and green when a full hit is ready.' },
  { id: 'crits', cat: 'fight', name: 'Bold crit particles', text: 'Critical and sharpness hits are easy to see.' },
  { id: 'bow', cat: 'fight', name: 'Bow and crossbow draw colors', text: 'The string goes from red through yellow to green as you draw.' },
  { id: 'arrows', cat: 'fight', name: 'Neon arrows', text: 'Lime fletching on arrows in flight and on the ground.' },
  { id: 'crystals', cat: 'fight', name: 'Bright crystals and wind charges', text: 'End crystals and wind charges stand out against the terrain.' },
  { id: 'gapple', cat: 'fight', name: 'Blue enchanted golden apple', text: 'Tells it apart from a normal golden apple at a glance.', color: '#0096ff' },
  { id: 'potions', cat: 'fight', name: 'Bold potion colors', text: 'The whole bottle and its outline show the potion color, so you grab healing faster.' },
  { id: 'mace', cat: 'fight', name: 'Mace enchantment handle', text: 'A red handle means Breach, a green handle means Density.', note: 'Reads the usual enchantment sets. Unusual combinations keep the normal handle.' },
  { id: 'wither', cat: 'fight', name: 'Clear wither hearts', text: 'Withered hearts are light grey, so you can still count them.' },
  { id: 'sounds', cat: 'fight', name: 'Quieter noise', text: 'Turns down explosions, rain and the burning sound, so you hear footsteps.' },

  { id: 'crosshair', cat: 'view', name: 'Crosshair', text: 'A clean crosshair in the shape you choose.', select: ['shape', 'gap', { gap: 'Cross with a gap', plus: 'Small plus', dot: 'Dot', circle: 'Circle', x: 'X' }] },
  { id: 'fire', cat: 'view', name: 'Low fire', text: 'Short flames, so burning does not hide the fight.' },
  { id: 'smallshield', cat: 'view', name: 'Low shield', text: 'The shield sits lower in your hand and covers less of the screen.' },
  { id: 'smalltotem', cat: 'view', name: 'Small totem', text: 'A small totem in hand, a small pop animation and small sparkles.' },
  { id: 'smallitems', cat: 'view', name: 'Small held items', text: 'Swords, tools, mace, spears, bows, food and blocks take up less room.' },
  { id: 'crumbs', cat: 'view', name: 'No food crumbs', text: 'Eating does not throw particles in your face.' },
  { id: 'overlays', cat: 'view', name: 'No screen overlays', text: 'Removes the pumpkin, vignette, nausea and underwater overlays, and thins out powder snow frost.' },
  { id: 'explosions', cat: 'view', name: 'Clear explosions', text: 'Hides explosion and smoke clouds, which helps most with crystals and anchors.' },
  { id: 'particles', cat: 'view', name: 'Smaller particles', text: 'Smaller sweep, wind, potion, bubble and damage particles.' },
  { id: 'blockparticles', cat: 'view', name: 'No block particles', text: 'No dust from breaking blocks or sprinting.' },
  { id: 'glint', cat: 'view', name: 'Faint armor glint', text: 'Enchanted armor barely shimmers.' },
  { id: 'hook', cat: 'view', name: 'Hidden fishing hook', text: 'The bobber does not block your view when you rod someone.' },
  { id: 'shadow', cat: 'view', name: 'No entity shadows', text: 'Removes the round shadow under players and mobs.' },
  { id: 'weather', cat: 'view', name: 'Thin rain and small sun', text: 'Rain and snow are barely visible and the sun is smaller.' },
  { id: 'nofog', cat: 'view', name: 'No fog', text: 'Removes distance and Nether fog. See through water and lava when your head is inside.', select: ['keep', 'effects', { effects: 'Keep Blindness and Darkness', none: 'Remove those too' }], note: 'With Sodium this mainly affects players and mobs, because Sodium draws the terrain with its own fog.' },
  { id: 'spyglass', cat: 'view', name: 'Clear spyglass', text: 'Zoom without the black frame.' },
  { id: 'mobwalls', cat: 'view', name: 'Mobs through walls', text: 'Hostile mobs are visible behind blocks and glow in the dark.', note: 'Works for mobs near you: the game does not draw what is deep behind closed terrain. Does not work on players. Armor on mobs is hidden behind their body.' },
  { id: 'fullbright', cat: 'view', name: 'Fullbright', text: 'Bright caves and nights.' },

  { id: 'traps', cat: 'world', name: 'Trap finder', text: 'White frame around cobwebs, red tripwire and red pressure plates.' },
  { id: 'anchor', cat: 'world', name: 'Anchor charge bars', text: 'A respawn anchor shows its charge on every side, from red to green.' },
  { id: 'hazards', cat: 'world', name: 'Hazard blocks', text: 'Blue frame on powder snow and red berry bushes.' },
  { id: 'ores', cat: 'world', name: 'Ore borders', text: 'A colored frame around every ore you can see.' },
  { id: 'water', cat: 'world', name: 'Clear water', text: 'See-through water for fights near rivers and oceans.' },
  { id: 'clearlava', cat: 'world', name: 'Clear lava', text: 'See what is under the lava, and who is in it.', note: 'Vanilla only. Sodium draws blocks its own way, so there lava looks normal. Add No fog to see while you are inside lava.' },
  { id: 'leaves', cat: 'world', name: 'See-through leaves', text: 'Leaves keep an outline and a few specks, so nobody hides in a tree.' },
  { id: 'lowgrass', cat: 'world', name: 'Low grass', text: 'Tall grass and ferns become short stubble.' },
  { id: 'glass', cat: 'world', name: 'Clear glass', text: 'Glass shows only its corners, and stained glass is much clearer.' },
  { id: 'holes', cat: 'world', name: 'Crystal blocks', text: 'Green frame on bedrock and purple frame on obsidian, to find safe holes and places for crystals.' },
  { id: 'tnt', cat: 'world', name: 'Bright TNT', text: 'A thick yellow frame on TNT.' },
  { id: 'portal', cat: 'world', name: 'Clear nether portal', text: 'You can see who is waiting on the other side.' },
  { id: 'beams', cat: 'world', name: 'Thin beams', text: 'Slim beacon and end crystal beams.' },

  { id: 'hotbar', cat: 'gui', name: 'Glass hotbar', text: 'See-through hotbar with a bright frame on the selected slot.' },
  { id: 'containers', cat: 'gui', name: 'Glass inventories', text: 'Inventory, chests, shulkers and every other container as dark glass, so you can see the fight behind them.' },
  { id: 'widgets', cat: 'gui', name: 'Glass buttons and menus', text: 'Buttons, sliders, tooltips, pop-ups and lists in the same style.' },

  { id: 'panorama', cat: 'menu', name: 'Animated night panorama', text: 'Aurora, lightning, shooting stars and beacon beams behind the main menu.', note: 'Keep Panorama Scroll Speed above 0 in the accessibility options, or the picture stands still.' },
  { id: 'loading', cat: 'menu', name: 'Edge loading screen', text: 'Night scene when you reload or switch packs.', note: 'The first loading screen after starting the game cannot be changed by a pack.' },
  { id: 'title', cat: 'menu', name: 'Edge PvP title', text: '“Edge PvP” under the Minecraft logo and 56 PvP splash texts.' },
];

const all = PARTS.map(p => p.id);
const core = ['shieldcd', 'shieldlow', 'blocking', 'eating', 'potions', 'count', 'lowstack', 'lowdur', 'cooldown', 'hitflash', 'attack', 'crits', 'crosshair',
  'fire', 'smallshield', 'smallitems', 'crumbs', 'overlays', 'shadow', 'weather', 'hotbar'];
export const PRESETS = [
  { id: 'best', name: 'Best of everything', ids: all },
  { id: 'crystal', name: 'Crystal', ids: [...core, 'smalltotem', 'crystals', 'explosions', 'particles', 'anchor', 'holes', 'tnt', 'beams', 'gapple', 'sounds', 'traps', 'containers'] },
  { id: 'sword', name: 'Sword and axe', ids: [...core, 'particles', 'glint', 'hook', 'bow', 'arrows'] },
  { id: 'mace', name: 'Mace', ids: [...core, 'mace', 'crystals', 'particles', 'smalltotem', 'glint', 'wither'] },
  { id: 'uhc', name: 'UHC', ids: [...core, 'bow', 'arrows', 'water', 'hook', 'traps', 'hazards', 'gapple', 'leaves', 'lowgrass', 'clearlava'] },
  { id: 'none', name: 'Clear all', ids: [] },
];
