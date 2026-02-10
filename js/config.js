// ===== config.js - Game Data Tables =====

const GAME_VERSION = 'v2.1.0';

const SCREEN_W = 80;
const SCREEN_H = 30;

// Tile definitions: char -> { color, bg, walkable, name }
const TILES = {
  '.': { color: '#4a4', bg: '#111', walkable: true, name: 'grass' },
  'T': { color: '#183', bg: '#111', walkable: false, name: 'forest' },
  '~': { color: '#38f', bg: '#112', walkable: false, name: 'water' },
  '^': { color: '#a73', bg: '#111', walkable: false, name: 'mountain' },
  '#': { color: '#888', bg: '#222', walkable: false, name: 'wall' },
  '+': { color: '#da4', bg: '#222', walkable: true, name: 'door' },
  '=': { color: '#a86', bg: '#124', walkable: true, name: 'bridge' },
  'D': { color: '#a3f', bg: '#212', walkable: false, name: 'darkwall' },
  ' ': { color: '#333', bg: '#111', walkable: true, name: 'floor' },
  '*': { color: '#ff0', bg: '#111', walkable: true, name: 'treasure' },
  'N': { color: '#ff0', bg: '#111', walkable: false, name: 'npc', display: '@' },
  'K': { color: '#ff0', bg: '#222', walkable: true, name: 'king', display: 'K' },
  'S': { color: '#f80', bg: '#222', walkable: true, name: 'shop', display: '$' },
  'P': { color: '#f8f', bg: '#212', walkable: true, name: 'princess', display: '@' },
  'B': { color: '#f00', bg: '#212', walkable: false, name: 'boss', display: 'B' },
};

// Zone definitions by row ranges (30-row map)
const ZONES = [
  { name: 'maou_castle', rowStart: 0, rowEnd: 3, encounterRate: 0, minLv: 10 },
  { name: 'mountain', rowStart: 4, rowEnd: 8, encounterRate: 0.08, minLv: 6 },
  { name: 'forest_river', rowStart: 9, rowEnd: 14, encounterRate: 0.06, minLv: 3 },
  { name: 'plains_town', rowStart: 15, rowEnd: 21, encounterRate: 0.04, minLv: 1 },
  { name: 'start_castle', rowStart: 22, rowEnd: 29, encounterRate: 0.03, minLv: 1 },
];

// Zone enemy lists
const ZONE_ENEMIES = {
  start_castle: ['slime', 'bat'],
  plains_town: ['slime', 'bat', 'skeleton'],
  forest_river: ['skeleton', 'orc', 'ghost'],
  mountain: ['ghost', 'phisicalai'],
  maou_castle: [],
};

// Enemy data
const ENEMIES = {
  slime: { name: 'スライム', hp: 5, atk: 4, def: 2, exp: 3, gold: 3, spells: [] },
  bat: { name: 'コウモリ', hp: 8, atk: 7, def: 3, exp: 5, gold: 5, spells: [] },
  skeleton: { name: 'スケルトン', hp: 18, atk: 14, def: 8, exp: 12, gold: 15, spells: [] },
  orc: { name: 'オーク', hp: 30, atk: 20, def: 12, exp: 20, gold: 25, spells: [] },
  ghost: { name: 'ゴースト', hp: 25, atk: 18, def: 6, exp: 25, gold: 30, spells: ['heal'] },
  phisicalai: { name: 'フィジカルAI', hp: 50, atk: 32, def: 20, exp: 40, gold: 50, spells: [] },
  dragon: { name: 'ドラゴン', hp: 80, atk: 42, def: 25, exp: 80, gold: 100, spells: ['fireball'], isBoss: true },
  maou: { name: 'まおう', hp: 150, atk: 55, def: 30, exp: 0, gold: 0, spells: ['fireball', 'heal'], isBoss: true },
};

// Enemy ASCII art (compact)
const ENEMY_AA = {
  slime: [
    '    ___    ',
    '  /     \\  ',
    ' |  o o  | ',
    ' |   ~   | ',
    '  \\_____/  ',
  ],
  bat: [
    ' \\       / ',
    '  \\ ^ ^ /  ',
    '   |o o|   ',
    '   | v |   ',
    '    \\_/    ',
  ],
  skeleton: [
    '   _____   ',
    '  / o o \\  ',
    '  | === |  ',
    '  _|   |_  ',
    ' | |   | | ',
    '   |   |   ',
    '  _|   |_  ',
  ],
  orc: [
    '   /\\_/\\   ',
    '  | o o |  ',
    '  | \\_/ |  ',
    '  |     |  ',
    ' /|     |\\ ',
    ' ||=====|| ',
    '  |     |  ',
  ],
  ghost: [
    '   .---.   ',
    '  / o o \\  ',
    ' |   ^   | ',
    ' |       | ',
    '  \\ ~ ~ /  ',
    '   ~~~~~   ',
  ],
  phisicalai: [
    '  [=====]  ',
    '  | . . |  ',
    '  |  =  |  ',
    ' /|     |\\ ',
    '|=|=====|=|',
    '  |     |  ',
    '  |     |  ',
    ' /|     |\\ ',
  ],
  dragon: [
    '     /\\    ',
    '    /  \\ ^ ',
    '   / o  \\| ',
    '  /  ==  \\ ',
    ' / /    \\ \\',
    '|_/ \\  / \\_|',
    '    /\\/\\   ',
    '   /    \\  ',
    '  / /\\/\\ \\ ',
    '  \\/    \\/ ',
  ],
  maou: [
    '   |\\/\\/|   ',
    '  /      \\  ',
    ' | \\    / | ',
    ' |  \\  /  | ',
    ' |  O  O  | ',
    ' |   /\\   | ',
    ' |  ====  | ',
    '  \\      /  ',
    '  /|    |\\  ',
    ' / |====| \\ ',
    '|  |    |  |',
    '   |    |   ',
    '  /|    |\\  ',
  ],
};

// Level table: level -> { exp, maxHp, maxMp, atk, def, spell }
const LEVELS = {
  1:  { exp: 0,   maxHp: 15, maxMp: 0,  atk: 6,  def: 4,  spell: null },
  2:  { exp: 7,   maxHp: 22, maxMp: 0,  atk: 9,  def: 5,  spell: null },
  3:  { exp: 20,  maxHp: 30, maxMp: 5,  atk: 12, def: 8,  spell: 'heal' },
  4:  { exp: 45,  maxHp: 38, maxMp: 8,  atk: 16, def: 11, spell: null },
  5:  { exp: 85,  maxHp: 48, maxMp: 12, atk: 20, def: 14, spell: 'fireball' },
  6:  { exp: 140, maxHp: 58, maxMp: 18, atk: 25, def: 18, spell: null },
  7:  { exp: 210, maxHp: 70, maxMp: 24, atk: 30, def: 22, spell: 'healmore' },
  8:  { exp: 300, maxHp: 85, maxMp: 32, atk: 36, def: 26, spell: null },
  9:  { exp: 400, maxHp: 100, maxMp: 40, atk: 42, def: 30, spell: 'firebreath' },
  10: { exp: 520, maxHp: 120, maxMp: 50, atk: 50, def: 35, spell: null },
};

// Spells
const SPELLS = {
  heal:       { name: 'カイフク', mp: 3, type: 'heal', power: 25, desc: 'HPを回復' },
  fireball:   { name: 'モヤス', mp: 4, type: 'attack', power: 20, desc: '炎で攻撃' },
  healmore:   { name: 'スーパーカイフク', mp: 8, type: 'heal', power: 60, desc: 'HPを大回復' },
  firebreath: { name: 'ダイエンジョウ', mp: 12, type: 'attack', power: 50, desc: '大炎で攻撃' },
};

// Weapons
const WEAPONS = {
  none:        { name: 'なし', atk: 0, price: 0 },
  club:        { name: 'こんぼう', atk: 4, price: 10 },
  copper_sword:{ name: 'どうのつるぎ', atk: 10, price: 50 },
  iron_sword:  { name: 'てつのつるぎ', atk: 20, price: 200 },
  steel_sword: { name: 'はがねのつるぎ', atk: 32, price: 800 },
  legend_sword:{ name: 'でんせつのつるぎ', atk: 45, price: 0 },
};

// Armor
const ARMORS = {
  none:         { name: 'なし', def: 0, price: 0 },
  cloth:        { name: 'ぬののふく', def: 3, price: 10 },
  leather:      { name: 'かわのよろい', def: 8, price: 60 },
  chain:        { name: 'くさりかたびら', def: 16, price: 250 },
  iron_armor:   { name: 'てつのよろい', def: 25, price: 1000 },
  legend_armor: { name: 'でんせつのよろい', def: 38, price: 0 },
};

// Items
const ITEMS = {
  herb:       { name: 'やくそう', type: 'heal', power: 30, price: 8, desc: 'HPを30回復' },
  wing:       { name: 'キタクのつばさ', type: 'warp', price: 25, desc: '城に戻る' },
  bridge_key: { name: 'はしのカギ', type: 'quest', price: 0, desc: '橋を渡れるようになる' },
};

// NPC definitions: id -> { x, y, tileChar, displayChar, direction }
const NPC_DATA = {
  king:     { name: 'おうさま', color: '#ff0' },
  elder:    { name: 'まちのちょうろう', color: '#fc0' },
  soldier:  { name: 'へいし', color: '#aaa' },
  villager: { name: 'むらびと', color: '#8d8' },
  merchant: { name: 'しょうにん', color: '#f80' },
  princess: { name: 'おひめさま', color: '#f8f' },
};

// Damage formula
function calcDamage(atk, def) {
  const base = Math.floor(atk / 2 - def / 4);
  const variance = Math.floor(Math.random() * Math.floor(atk / 4 + 1));
  return Math.max(1, base + variance);
}

// Encounter check
function checkEncounter(zone) {
  return Math.random() < zone.encounterRate;
}

// Pick random enemy for zone
function pickEnemy(zoneName) {
  const list = ZONE_ENEMIES[zoneName];
  if (!list || list.length === 0) return null;
  return list[Math.floor(Math.random() * list.length)];
}
