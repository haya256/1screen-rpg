// ===== player.js - Player State, Level Up, Inventory =====

const player = {
  x: 33,
  y: 28,     // start just outside castle
  level: 1,
  exp: 0,
  gold: 0,
  hp: 15,
  maxHp: 15,
  mp: 0,
  maxMp: 0,
  baseAtk: 6,
  baseDef: 4,
  weapon: 'none',
  armor: 'none',
  spells: [],
  items: [{ id: 'herb', qty: 3 }],
  flags: {},    // quest flags
};

// Get total ATK (base + weapon)
function getPlayerAtk() {
  return player.baseAtk + (WEAPONS[player.weapon] ? WEAPONS[player.weapon].atk : 0);
}

// Get total DEF (base + armor)
function getPlayerDef() {
  return player.baseDef + (ARMORS[player.armor] ? ARMORS[player.armor].def : 0);
}

// Add exp and check level up - returns array of messages
function addExp(amount) {
  const messages = [];
  player.exp += amount;
  const nextLv = player.level + 1;
  if (nextLv <= 10 && player.exp >= LEVELS[nextLv].exp) {
    player.level = nextLv;
    const lvData = LEVELS[nextLv];
    const prevMaxHp = player.maxHp;
    const prevMaxMp = player.maxMp;
    player.maxHp = lvData.maxHp;
    player.maxMp = lvData.maxMp;
    player.baseAtk = lvData.atk;
    player.baseDef = lvData.def;
    // Increase HP/MP by the amount gained, not full recovery
    player.hp = Math.min(player.maxHp, player.hp + (lvData.maxHp - prevMaxHp));
    player.mp = Math.min(player.maxMp, player.mp + (lvData.maxMp - prevMaxMp));
    messages.push(`レベルが ${nextLv} にあがった！`);
    messages.push(`HP:${lvData.maxHp} MP:${lvData.maxMp} ATK:${lvData.atk} DEF:${lvData.def}`);
    if (lvData.spell && !player.spells.includes(lvData.spell)) {
      player.spells.push(lvData.spell);
      messages.push(`${SPELLS[lvData.spell].name}のじゅもんを おぼえた！`);
    }
  }
  return messages;
}

// Add item to inventory
function addItem(itemId, qty) {
  qty = qty || 1;
  const existing = player.items.find(i => i.id === itemId);
  if (existing) {
    existing.qty += qty;
  } else {
    player.items.push({ id: itemId, qty });
  }
}

// Remove item from inventory
function removeItem(itemId, qty) {
  qty = qty || 1;
  const existing = player.items.find(i => i.id === itemId);
  if (existing) {
    existing.qty -= qty;
    if (existing.qty <= 0) {
      player.items = player.items.filter(i => i.id !== itemId);
    }
    return true;
  }
  return false;
}

// Check if player has item
function hasItem(itemId) {
  const item = player.items.find(i => i.id === itemId);
  return item && item.qty > 0;
}

// Equip weapon
function equipWeapon(weaponId) {
  player.weapon = weaponId;
}

// Equip armor
function equipArmor(armorId) {
  player.armor = armorId;
}

// Heal player
function healPlayer(amount) {
  player.hp = Math.min(player.maxHp, player.hp + amount);
}

// Use MP
function useMp(amount) {
  if (player.mp >= amount) {
    player.mp -= amount;
    return true;
  }
  return false;
}

// Full heal (inn / level up)
function fullHeal() {
  player.hp = player.maxHp;
  player.mp = player.maxMp;
}

// Warp to starting castle
function warpToCastle() {
  player.x = 33;
  player.y = 28;
}

// Reset player for new game
function resetPlayer() {
  player.x = 33;
  player.y = 28;
  player.level = 1;
  player.exp = 0;
  player.gold = 0;
  player.hp = 15;
  player.maxHp = 15;
  player.mp = 0;
  player.maxMp = 0;
  player.baseAtk = 6;
  player.baseDef = 4;
  player.weapon = 'none';
  player.armor = 'none';
  player.spells = [];
  player.items = [{ id: 'herb', qty: 3 }];
  player.flags = {};
}
