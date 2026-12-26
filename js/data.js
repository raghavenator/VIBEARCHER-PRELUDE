'use strict';
// All tunable content lives here: bows, arrows, enemies, kingdoms, upgrades, waves.
const VA = (window.VA = {});

// auto: true = keeps streaming while the string is held in the pull/drag schemes.
VA.BOWS = {
  long:   { name: 'Longbow', tag: 'Accurate', best: 'Picking off single targets',      rate: 1.9, dmg: 34,  speed: 1500, spread: 0.004, shots: 1, cost: 0,    desc: 'Steady and accurate. Hits hard.' },
  swift:  { name: 'Swiftbow', tag: 'Rapid fire', best: 'Runners and small groups',     rate: 5.5, dmg: 15,  speed: 1450, spread: 0.012, shots: 1, cost: 110,  auto: true, desc: 'Hold to stream five arrows a second.' },
  tri:    { name: 'Trident Bow', tag: 'Triple shot', best: 'Clusters at mid range',  rate: 1.8, dmg: 25,  speed: 1450, spread: 0.006, shots: 3, fan: 0.045, cost: 260, desc: 'Looses three arrows in a fan.' },
  gat:    { name: 'Gatling Bow', tag: 'Machine gun', best: 'Spraying special arrows everywhere',  rate: 16,  dmg: 11,  speed: 1500, spread: 0.028, shots: 1, cost: 850,  auto: true, desc: 'A machine gun that happens to fire arrows.' },
  ball:   { name: 'Ballista', tag: 'Pierces a line', best: 'Brutes, siege engines and bosses',     rate: 0.9, dmg: 135, speed: 1900, spread: 0.002, shots: 1, pierce: 5, big: 1.9, cost: 600, desc: 'One huge bolt, straight through a whole line.' },
  dragon: { name: 'Dragonspine', tag: 'Double machine gun', best: 'Absolutely everything',  rate: 15,  dmg: 12,  speed: 1600, spread: 0.05,  shots: 2, fan: 0.03, cost: 2300, auto: true, desc: 'Thirty arrows a second. Good luck, everyone else.' },
};
VA.BOW_ORDER = ['long', 'swift', 'tri', 'gat', 'ball', 'dragon'];

// focus = energy per shot (scaled down for fast bows). Campaign only; Free Fire ignores it.
VA.ARROWS = {
  iron:   { name: 'Iron', tag: 'Free shot', best: 'Saving focus for later',     color: '#d9dee3', focus: 0,  cost: 0,   desc: 'Free, plain and reliable.' },
  fire:   { name: 'Fire', tag: 'Burns', best: 'Brutes and bosses with lots of health',     color: '#ff7a2f', focus: 3,  cost: 60,  desc: 'Sets enemies alight for 3 seconds.' },
  frost:  { name: 'Frost', tag: 'Slows', best: 'Riders and runners closing in',    color: '#8fe3ff', focus: 3,  cost: 90,  desc: 'Slows whatever it hits by half.' },
  bodkin: { name: 'Bodkin', tag: 'Pierces armour', best: 'Shields and the Cogsworn',   color: '#c9b7ff', focus: 4,  cost: 150, desc: 'Ignores armour and shields, pierces four.' },
  powder: { name: 'Powder', tag: 'Explodes', best: 'Tight crowds',   color: '#ffd23f', focus: 15,  cost: 280, desc: 'Explodes on impact.' },
  venom:  { name: 'Venom', tag: 'Poison cloud', best: 'Packs stuck at your walls',    color: '#9be348', focus: 10,  cost: 320, desc: 'Leaves a poison cloud behind.' },
  volt:   { name: 'Volt', tag: 'Chain lightning', best: 'Spread-out groups and flyers',     color: '#6fa8ff', focus: 10,  cost: 400, desc: 'Lightning jumps between four enemies.' },
  split:  { name: 'Splinter', tag: 'Splits into six', best: 'Wide hordes at long range', color: '#ff9ec4', focus: 13,  cost: 440, desc: 'Bursts into six arrows mid-flight.' },
  void:   { name: 'Void', tag: 'Pulls enemies in', best: 'Setting up Powder or Venom',     color: '#b06cff', focus: 18, cost: 750, desc: 'Opens a well that drags a crowd together.' },
};
VA.ARROW_ORDER = ['iron', 'fire', 'frost', 'bodkin', 'powder', 'venom', 'volt', 'split', 'void'];

VA.ABILITIES = {
  storm:  { name: 'Arrow Storm', tag: 'Hits the whole field', key: 'Z', cd: 38, color: '#ff8a3c', desc: 'Rains arrows on the field' },
  freeze: { name: 'Deep Freeze', tag: 'Stops everyone for 4 seconds', key: 'X', cd: 45, color: '#8fe3ff', desc: 'Freezes every enemy' },
  mend:   { name: 'Mend Walls', tag: 'Restores 33% health',  key: 'C', cd: 50, color: '#7fe08a', desc: 'Repairs a third of the castle' },
};

// Your army. look = which model to use, block = how many enemies one soldier can hold back.
VA.TROOPS = {
  footman:  { name: 'Footman',  key: 'A', look: 'grunt',  tag: 'Front line',    best: 'Cheap bodies to slow a rush',     price: 10,  hp: 75,  dmg: 14, rate: 0.9, speed: 62,  reach: 12,  block: 3, desc: 'A solid sword arm. Send a handful.' },
  guard:    { name: 'Guard',    key: 'S', look: 'shield', tag: 'Blocks',        best: 'Holding a crowd under your arrows', price: 22, hp: 210, dmg: 9,  rate: 1.1, speed: 50,  reach: 12,  block: 7, desc: 'Big shield, big health. Stops seven at once.' },
  ranger:   { name: 'Ranger',   key: 'D', look: 'archer', tag: 'Ranged',        best: 'Flyers and backing up a front line', price: 18, hp: 45,  dmg: 17, rate: 1.2, speed: 56,  reach: 470, block: 1, ranged: true, desc: 'Shoots from behind the others.' },
  cleric:   { name: 'Cleric',   key: 'F', look: 'shaman', tag: 'Heals troops',  best: 'Keeping Guards and Champions alive', price: 30, hp: 65,  dmg: 0,  rate: 1,   speed: 54,  reach: 150, block: 1, heal: 16, desc: 'Heals every soldier standing nearby.' },
  knight:   { name: 'Knight',   key: 'G', look: 'rider',  tag: 'Charges',       best: 'Siege engines, archers and shamans', price: 45, hp: 170, dmg: 32, rate: 1.1, speed: 150, reach: 16,  block: 4, charge: 3, desc: 'The first hit of a charge does triple damage.' },
  champion: { name: 'Champion', key: 'H', look: 'brute',  tag: 'Sweeps groups', best: 'Brutes, bosses and thick crowds',   price: 160, hp: 420, dmg: 36, rate: 1.4, speed: 42, reach: 18,  block: 7, sweep: 60, desc: 'A giant with a greatsword. Hits everyone in reach.' },
};
VA.TROOP_ORDER = ['footman', 'guard', 'ranger', 'cleric', 'knight', 'champion'];

VA.UPGRADES = {
  might:    { name: 'Might',      max: 12, base: 50,  grow: 1.42, desc: '+12% arrow damage' },
  quick:    { name: 'Quickdraw',  max: 8,  base: 70,  grow: 1.5,  desc: '+8% firing rate' },
  walls:    { name: 'Thick Walls',max: 8,  base: 45,  grow: 1.45, desc: '+25% castle health' },
  focus:    { name: 'Focus',      max: 8,  base: 55,  grow: 1.45, desc: 'More focus, faster refill' },
  garrison: { name: 'Garrison',   max: 5,  base: 140, grow: 1.7,  desc: 'Another archer on the wall' },
  eagle:    { name: 'Eagle Eye',  max: 5,  base: 80,  grow: 1.55, desc: '+30% headshot damage' },
  mason:    { name: 'Masons',     max: 5,  base: 70,  grow: 1.5,  desc: 'Castle slowly repairs itself' },
  drill:    { name: 'Drill',      max: 6,  base: 60,  grow: 1.5,  desc: '+18% troop health and damage' },
  bounty:   { name: 'Bounty',     max: 5,  base: 90,  grow: 1.6,  desc: '+12% gold from kills' },
};

VA.KINGDOMS = {
  ash: {
    name: 'Ashmoor Reavers', trait: 'Loud, angry and in no particular order.',
    main: '#b5392b', dark: '#7c231c', trim: '#f0a13a', skin: '#86a05a', metal: '#6b6570', mount: '#4b3a35', head: 'horn',
    sky: ['#33406e', '#c65b45', '#f8bd6a'], sun: '#ffe2a0', hills: ['#8d4f57', '#5f3a4c', '#3b2b3c'], ground: ['#6f7a3a', '#3f4a26'], tree: '#33401f',
  },
  frost: {
    name: 'Frostmark Clans', trait: 'Tougher than they look. Shrug off cold.',
    main: '#3a76a8', dark: '#234c70', trim: '#eef4f7', skin: '#e8bd9b', metal: '#93a6b3', mount: '#cfd8dd', head: 'fur',
    sky: ['#1b3b5c', '#6396b8', '#dfecef'], sun: '#ffffff', hills: ['#9ebccc', '#6d93ab', '#466b84'], ground: ['#e6eff2', '#a9c0cb'], tree: '#3d6470',
  },
  dune: {
    name: 'Sunspear Riders', trait: 'Fast. Very fast.',
    main: '#d99527', dark: '#99611a', trim: '#1c7f78', skin: '#96623f', metal: '#c9b27a', mount: '#8a5b34', head: 'wrap',
    sky: ['#2b86a3', '#f0cd86', '#fdeec6'], sun: '#fff6d6', hills: ['#dfae66', '#c78d4b', '#a06a39'], ground: ['#e3c07c', '#b98d4e'], tree: '#5f7a3c',
  },
  grave: {
    name: 'Hollow Court', trait: 'Some of them get back up.',
    main: '#54467a', dark: '#352b50', trim: '#7fe0a0', skin: '#ebe6d3', metal: '#7d8a86', mount: '#d3cfbd', head: 'skull',
    sky: ['#0e1224', '#2a3552', '#64857f'], sun: '#e6f2dd', hills: ['#364459', '#273246', '#1a2233'], ground: ['#4b5f4c', '#27352c'], tree: '#141c22',
  },
  cog: {
    name: 'Cogsworn Dominion', trait: 'Armoured. Bodkin and Volt cut through.',
    main: '#7d5a38', dark: '#523a24', trim: '#ecbd4e', skin: '#a9b2b5', metal: '#b98d45', mount: '#6d7478', head: 'cog',
    sky: ['#3c4650', '#94826b', '#e3c493'], sun: '#ffdf9c', hills: ['#7b7061', '#5a5249', '#3e3934'], ground: ['#7d7855', '#47442f'], tree: '#33331f',
  },
};
VA.KINGDOMS.you = { name: 'Your castle', main: '#2c7a78', dark: '#1d4f50', trim: '#f3e3bd', skin: '#e8bd9b', metal: '#b9c2ca', mount: '#e9dfcd', head: 'none' };
VA.KINGDOM_ORDER = ['ash', 'frost', 'dune', 'grave', 'cog'];

// w = spawn weight (how much of a wave's budget it eats)
VA.FOES = {
  grunt:  { hp: 30,  speed: 50,  dmg: 6,  gold: 3,  s: 1,    h: 58,  hw: 13, w: 1 },
  runner: { hp: 18,  speed: 98,  dmg: 4,  gold: 3,  s: 0.88, h: 51,  hw: 12, w: 1 },
  shield: { hp: 42,  speed: 40,  dmg: 6,  gold: 5,  s: 1.02, h: 59,  hw: 15, w: 2, shield: 60 },
  archer: { hp: 22,  speed: 46,  dmg: 5,  gold: 5,  s: 0.96, h: 56,  hw: 13, w: 1.7, range: 560, rate: 2.6 },
  shaman: { hp: 55,  speed: 42,  dmg: 5,  gold: 9,  s: 1.05, h: 61,  hw: 14, w: 3, range: 420, rate: 3, heal: 9 },
  rider:  { hp: 62,  speed: 125, dmg: 10, gold: 8,  s: 1,    h: 80,  hw: 28, w: 2.6 },
  flyer:  { hp: 26,  speed: 74,  dmg: 6,  gold: 6,  s: 1,    h: 40,  hw: 24, w: 2, fly: true },
  brute:  { hp: 170, speed: 31,  dmg: 20, gold: 13, s: 1.7,  h: 98,  hw: 24, w: 5 },
  siege:  { hp: 230, speed: 27,  dmg: 28, gold: 20, s: 1,    h: 76,  hw: 46, w: 7, range: 720, rate: 4.5 },
  boss:   { hp: 1300,speed: 23,  dmg: 45, gold: 140,s: 2.9,  h: 170, hw: 42, w: 40 },
};
VA.FOE_NAMES = {
  ash:   { grunt: 'Reaver', runner: 'Cutthroat', shield: 'Bulwark', archer: 'Slinger', shaman: 'Ember Seer', rider: 'Warg Rider', flyer: 'Soot Bat', brute: 'Ogre', siege: 'Stone Hurler', boss: 'Warlord Grask' },
  frost: { grunt: 'Clansman', runner: 'Skirmisher', shield: 'Shieldmaiden', archer: 'Hunter', shaman: 'Rime Witch', rider: 'Elk Rider', flyer: 'Snow Owl', brute: 'Frost Giant', siege: 'Ice Thrower', boss: 'Jarl Hroknir' },
  dune:  { grunt: 'Spearman', runner: 'Sand Runner', shield: 'Sun Guard', archer: 'Dune Archer', shaman: 'Mirage Caller', rider: 'Lancer', flyer: 'Vulture', brute: 'Colossus', siege: 'Sun Engine', boss: 'Queen Sarrakh' },
  grave: { grunt: 'Skeleton', runner: 'Ghoul', shield: 'Tomb Guard', archer: 'Bone Archer', shaman: 'Necromancer', rider: 'Pale Rider', flyer: 'Wraith Bat', brute: 'Abomination', siege: 'Bonepult', boss: 'The Hollow King' },
  cog:   { grunt: 'Automaton', runner: 'Spring Imp', shield: 'Plate Drone', archer: 'Bolt Drone', shaman: 'Mechanist', rider: 'Iron Steed', flyer: 'Bomb Balloon', brute: 'Furnace Hulk', siege: 'Steam Cannon', boss: 'Lord Regulator' },
};

VA.INTENSITY = {
  chill:  { name: 'Chill',  rate: 1.4, cap: 60 },
  steady: { name: 'Steady', rate: 3.5, cap: 120 },
  swarm:  { name: 'Swarm',  rate: 8,   cap: 200 },
  insane: { name: 'Insane', rate: 17,  cap: 320 },
};

VA.LAST_WAVE = 25;

// Which troop types appear, and how often, at a given campaign wave.
VA.mixFor = (n, kingdom) => {
  const m = { grunt: 6 };
  if (n >= 2) m.runner = 3;
  if (n >= 3) m.shield = 1.6;
  if (n >= 4) m.archer = 1.8;
  if (n >= 6) m.brute = 0.7;
  if (n >= 8) m.flyer = 1.5;
  if (n >= 9) m.rider = 1.3;
  if (n >= 11) m.shaman = 0.6;
  if (n >= 13) m.siege = 0.45;
  if (kingdom === 'dune') { m.rider = 3.5; m.runner = 4; }
  if (kingdom === 'frost') { m.shield = 2.6; m.brute = 1.1; }
  if (kingdom === 'grave') { m.grunt = 9; m.shaman = 1; m.flyer = 2; }
  if (kingdom === 'cog') { m.siege = 0.9; m.brute = 1.2; m.flyer = 2; }
  return m;
};
VA.pickFrom = (mix) => {
  let t = 0; for (const k in mix) t += mix[k];
  let r = Math.random() * t;
  for (const k in mix) { r -= mix[k]; if (r <= 0) return k; }
  return 'grunt';
};
VA.kingdomForWave = (n) => VA.KINGDOM_ORDER[Math.floor((n - 1) / 5) % 5];
VA.buildWave = (n) => {
  const kingdom = VA.kingdomForWave(n), mix = VA.mixFor(n, kingdom);
  let budget = 8 + n * 6.5 + n * n * 0.32;
  const boss = n % 5 === 0, list = [];
  if (boss) budget *= 0.7;
  while (budget > 0) { const t = VA.pickFrom(mix); list.push(t); budget -= VA.FOES[t].w; }
  // Squads: bursts of enemies with short breathers between them
  const span = Math.min(62, 14 + n * 2.1), squads = Math.max(2, Math.round(span / 9));
  const queue = list.map((type, i) => {
    const sq = Math.floor((i / list.length) * squads);
    return { t: 0.6 + sq * (span / squads) + Math.random() * (span / squads) * 0.6, type };
  });
  if (boss) queue.push({ t: span * 0.55, type: 'boss' });
  queue.sort((a, b) => a.t - b.t);
  return { n, kingdom, queue, hpScale: 1 + 0.12 * (n - 1) + 0.005 * (n - 1) ** 2, bonus: 30 + n * 9 };
};

// ---- War: army against army ----
VA.WAR_POWERS = {
  storm: { name: 'Arrow Storm', tag: 'Hits the whole field', key: 'Z', cd: 45, color: '#ff8a3c', desc: 'Your castle archers rain arrows on the enemy' },
  rally: { name: 'War Horn',    tag: 'Stronger and faster', key: 'X', cd: 40, color: '#ffd25e', desc: 'Your army moves and hits 40% harder for 7 seconds' },
  medic: { name: 'Field Medics',tag: 'Heals the army', key: 'C', cd: 50, color: '#7fe08a', desc: 'Every soldier recovers 40% health' },
};
VA.GROUPS = { inf: { name: 'Infantry', icon: 'footman', of: ['footman', 'guard', 'champion'] }, rng: { name: 'Ranged', icon: 'ranger', of: ['ranger', 'cleric'] }, cav: { name: 'Cavalry', icon: 'knight', of: ['knight'] } };
VA.groupOf = (id) => Object.keys(VA.GROUPS).find((g) => VA.GROUPS[g].of.includes(id));
VA.FORMATIONS = {
  line:   { name: 'Battle line', desc: 'Balanced ranks. Archers safe at the back.' },
  wall:   { name: 'Shield wall', desc: 'Infantry on Hold take 30% less damage.' },
  wedge:  { name: 'Wedge',       desc: 'Hits 30% harder for the first 12 seconds.' },
  loose:  { name: 'Loose order', desc: 'Arrows and rocks do half damage.' },
};
VA.WAR_UPS = {
  arms:    { name: 'Sharper steel', max: 8, base: 90,  grow: 1.4,  desc: '+12% damage for every soldier' },
  armour:  { name: 'Better armour', max: 8, base: 90,  grow: 1.4,  desc: '+12% health for every soldier' },
  command: { name: 'Command tent',  max: 8, base: 70,  grow: 1.35, desc: 'Lead 6 more soldiers' },
  medics:  { name: 'Infirmary',     max: 5, base: 80,  grow: 1.5,  desc: '10% more of your fallen recover' },
  supply:  { name: 'Supply lines',  max: 5, base: 100, grow: 1.5,  desc: '+15% gold from every battle' },
};
VA.WAR_LAST = 15;
VA.WAR_STAGES = ['Border clash', 'Open field', 'Siege'];
VA.warInfo = (n) => { const kingdom = VA.KINGDOM_ORDER[Math.floor((n - 1) / 3) % 5], stage = (n - 1) % 3; return { n, kingdom, stage, siege: stage === 2, name: VA.WAR_STAGES[stage] }; };
VA.warCap = () => 24 + 6 * (VA.save.war.up.command || 0);
// The defending army for a conquest battle: { type: count }
VA.warFoes = (n) => {
  const { kingdom, siege } = VA.warInfo(n), mix = VA.mixFor(Math.min(20, 2 + n * 1.5), kingdom), foes = {};
  let budget = 14 + n * 9 + n * n * 0.75; if (siege) { foes.boss = 1; budget *= 0.75; }
  while (budget > 0) { const t = VA.pickFrom(mix); foes[t] = (foes[t] || 0) + 1; budget -= VA.FOES[t].w; }
  return foes;
};
VA.warLoot = (n, win) => Math.round((win ? 90 + n * 38 : 80 + n * 38) * (1 + 0.15 * (VA.save.war.up.supply || 0)));
VA.freshWar = () => ({ battle: 1, gold: 120, army: { footman: 8, guard: 2, ranger: 4 }, up: {}, fresh: {}, formation: 'line', won: false, foes: null, foesFor: 0 });

// ---- Save data ----
const SAVE_KEY = 'vibearcher-prelude-v1';
VA.freshCampaign = () => ({ wave: 1, gold: 0, bows: ['long'], arrows: ['iron'], up: {}, army: { footman: 3 }, bow: 'long', arrow: 'iron', won: false });
VA.freshStats = () => ({ kills: 0, shots: 0, hits: 0, heads: 0, damage: 0, gold: 0, longest: 0, combo: 0, time: 0, waves: 0, bosses: 0, bestRun: 0, army: 0, deployed: 0, battlesWon: 0, battlesLost: 0, byArrow: {}, byKingdom: {}, byFoe: {} });
VA.save = {
  campaign: VA.freshCampaign(), stats: VA.freshStats(),
  settings: { scheme: 'auto', mute: false, shake: true, guide: true },
  war: VA.freshWar(), skirmish: { kingdom: 'ash', mine: { footman: 15, guard: 6, ranger: 10, cleric: 2, knight: 5, champion: 2 }, foes: { grunt: 13, runner: 4, shield: 7, archer: 9, rider: 6, brute: 8, shaman: 2 }, formation: 'line' },
  sandbox: { kingdom: 'mixed', intensity: 'steady', unbreakable: false },
};
try {
  const d = JSON.parse(localStorage.getItem(SAVE_KEY));
  if (d) for (const k in VA.save) Object.assign(VA.save[k], d[k]);
} catch (e) { /* private mode or damaged save: start fresh */ }
// Soldiers still on the field when the page was closed go back to the barracks
for (const k in VA.save.campaign.field || {}) VA.save.campaign.army[k] = (VA.save.campaign.army[k] || 0) + VA.save.campaign.field[k];
delete VA.save.campaign.field;
VA.persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(VA.save)); } catch (e) { /* storage unavailable */ } };
