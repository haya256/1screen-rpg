// ===== field.js - Field Movement, Collision, Encounters, NPC Interaction =====

let fieldMoveDelay = 0;
const MOVE_COOLDOWN = 8; // frames between moves

function updateField() {
  if (fieldMoveDelay > 0) {
    fieldMoveDelay--;
    return;
  }

  const dir = getDirectionHeld();
  if (dir.dx === 0 && dir.dy === 0) {
    // Check for confirm key to interact
    if (isConfirmPressed()) {
      checkInteraction();
    }
    // Check for menu
    if (isCancelPressed()) {
      openFieldMenu();
    }
    return;
  }

  const nx = player.x + dir.dx;
  const ny = player.y + dir.dy;

  // Bounds check
  if (nx < 0 || nx >= SCREEN_W || ny < 0 || ny >= SCREEN_H) return;

  const tile = getTile(nx, ny);

  // Boss tile - special handling (walkable=false but triggers battle)
  if (tile === 'B') {
    startBossBattle('maou');
    fieldMoveDelay = MOVE_COOLDOWN;
    return;
  }

  // NPC collision - can't walk into them
  if (tile === 'N') {
    talkToNPC(nx, ny);
    fieldMoveDelay = MOVE_COOLDOWN;
    return;
  }

  // Bridge requires key
  if (tile === '=') {
    if (!player.flags.bridge_key) {
      playSE('bump');
      showMessage('カギがないと わたれない…');
      fieldMoveDelay = MOVE_COOLDOWN;
      return;
    }
  }

  // Check walkability
  if (!isWalkable(nx, ny)) {
    playSE('bump');
    fieldMoveDelay = MOVE_COOLDOWN;
    return;
  }

  // Move player
  playSE('walk');
  player.x = nx;
  player.y = ny;
  fieldMoveDelay = MOVE_COOLDOWN;

  // Special tile interactions
  if (tile === 'K') {
    talkToKing();
  } else if (tile === 'S') {
    openShop();
  } else if (tile === 'P') {
    talkToPrincess();
  } else if (tile === '+') {
    // Door - just walk through
  } else if (tile === '*') {
    pickupTreasure(nx, ny);
  }

  // Random encounter check on walkable outdoor tiles
  if (tile === '.' || tile === 'T') {
    const zone = getZone(ny);
    if (zone && checkEncounter(zone)) {
      const enemyId = pickEnemy(zone.name);
      if (enemyId) {
        startBattle(enemyId);
      }
    }
  }
}

// Check for NPC in front of player
function checkInteraction() {
  // Check all 4 adjacent tiles
  const dirs = [{dx:0,dy:-1},{dx:0,dy:1},{dx:-1,dy:0},{dx:1,dy:0}];
  for (const d of dirs) {
    const tx = player.x + d.dx;
    const ty = player.y + d.dy;
    const tile = getTile(tx, ty);
    if (tile === 'N') {
      talkToNPC(tx, ty);
      return;
    }
  }
}

// Field menu
function openFieldMenu() {
  gameState = 'field_menu';
  fieldMenuCursor = 0;
}

let fieldMenuCursor = 0;
const FIELD_MENU_ITEMS = ['つよさ', 'じゅもん', 'どうぐ', 'そうび', 'とじる'];

function updateFieldMenu() {
  const prevFm = fieldMenuCursor;
  if (isKeyPressed('ArrowUp') || isKeyPressed('w')) {
    fieldMenuCursor = (fieldMenuCursor - 1 + FIELD_MENU_ITEMS.length) % FIELD_MENU_ITEMS.length;
  }
  if (isKeyPressed('ArrowDown') || isKeyPressed('s')) {
    fieldMenuCursor = (fieldMenuCursor + 1) % FIELD_MENU_ITEMS.length;
  }
  if (fieldMenuCursor !== prevFm) playSE('cursor');

  if (isConfirmPressed()) {
    playSE('confirm');
    switch (fieldMenuCursor) {
      case 0: gameState = 'status'; break;
      case 1: openFieldSpellMenu(); break;
      case 2: openFieldItemMenu(); break;
      case 3: gameState = 'equip_menu'; equipMenuCursor = 0; break;
      case 4: gameState = 'field'; break;
    }
  }
  if (isCancelPressed()) {
    playSE('cancel');
    gameState = 'field';
  }
}

function renderFieldMenu(buf) {
  drawBox(buf, 2, 2, 20, FIELD_MENU_ITEMS.length + 2, '#fff', '#008');
  for (let i = 0; i < FIELD_MENU_ITEMS.length; i++) {
    const prefix = i === fieldMenuCursor ? '>' : ' ';
    drawText(buf, 4, 3 + i, prefix + FIELD_MENU_ITEMS[i], '#fff', '#008');
  }
}

// Status screen
function renderStatus(buf) {
  drawBox(buf, 10, 2, 40, 16, '#fff', '#008');
  drawText(buf, 12, 3, 'ゆうしゃ のステータス', '#ff0', '#008');
  drawText(buf, 12, 5, `レベル: ${player.level}`, '#fff', '#008');
  drawText(buf, 12, 6, `HP: ${player.hp}/${player.maxHp}`, '#0f0', '#008');
  drawText(buf, 12, 7, `MP: ${player.mp}/${player.maxMp}`, '#88f', '#008');
  drawText(buf, 12, 8, `ATK: ${getPlayerAtk()} (${player.baseAtk}+${WEAPONS[player.weapon].atk})`, '#fff', '#008');
  drawText(buf, 12, 9, `DEF: ${getPlayerDef()} (${player.baseDef}+${ARMORS[player.armor].def})`, '#fff', '#008');
  drawText(buf, 12, 10, `EXP: ${player.exp}`, '#fff', '#008');
  drawText(buf, 12, 11, `GOLD: ${player.gold}`, '#ff0', '#008');
  drawText(buf, 12, 12, `ぶき: ${WEAPONS[player.weapon].name}`, '#fff', '#008');
  drawText(buf, 12, 13, `よろい: ${ARMORS[player.armor].name}`, '#fff', '#008');
  drawText(buf, 12, 14, `つぎのレベルまで: ${player.level < 10 ? LEVELS[player.level+1].exp - player.exp : '---'}`, '#fff', '#008');
  drawText(buf, 12, 16, '[Enter/Z]で戻る', '#888', '#008');
}

function updateStatus() {
  if (isConfirmPressed() || isCancelPressed()) {
    playSE('cancel');
    gameState = 'field_menu';
  }
}

// Field spell menu
let fieldSpellCursor = 0;

function openFieldSpellMenu() {
  const healSpells = player.spells.filter(s => SPELLS[s].type === 'heal');
  if (healSpells.length === 0) {
    showMessage('つかえる じゅもんがない');
    return;
  }
  gameState = 'field_spell';
  fieldSpellCursor = 0;
}

function updateFieldSpell() {
  const healSpells = player.spells.filter(s => SPELLS[s].type === 'heal');
  const prevFs = fieldSpellCursor;
  if (isKeyPressed('ArrowUp') || isKeyPressed('w')) {
    fieldSpellCursor = (fieldSpellCursor - 1 + healSpells.length) % healSpells.length;
  }
  if (isKeyPressed('ArrowDown') || isKeyPressed('s')) {
    fieldSpellCursor = (fieldSpellCursor + 1) % healSpells.length;
  }
  if (fieldSpellCursor !== prevFs) playSE('cursor');
  if (isConfirmPressed()) {
    const spellId = healSpells[fieldSpellCursor];
    const spell = SPELLS[spellId];
    if (player.mp >= spell.mp) {
      player.mp -= spell.mp;
      playSE('heal');
      healPlayer(spell.power);
      showMessage(`${spell.name}！ HPが ${spell.power} かいふくした！`);
      gameState = 'field';
    } else {
      playSE('miss');
      showMessage('MPがたりない！');
    }
  }
  if (isCancelPressed()) {
    playSE('cancel');
    gameState = 'field_menu';
  }
}

function renderFieldSpell(buf) {
  const healSpells = player.spells.filter(s => SPELLS[s].type === 'heal');
  drawBox(buf, 2, 2, 30, healSpells.length + 2, '#fff', '#008');
  for (let i = 0; i < healSpells.length; i++) {
    const sp = SPELLS[healSpells[i]];
    const prefix = i === fieldSpellCursor ? '>' : ' ';
    drawText(buf, 4, 3 + i, `${prefix}${sp.name} MP:${sp.mp}`, '#fff', '#008');
  }
}

// Field item menu
let fieldItemCursor = 0;

function openFieldItemMenu() {
  if (player.items.length === 0) {
    showMessage('もちものがない');
    return;
  }
  gameState = 'field_item';
  fieldItemCursor = 0;
}

function updateFieldItem() {
  const prevFi = fieldItemCursor;
  if (isKeyPressed('ArrowUp') || isKeyPressed('w')) {
    fieldItemCursor = (fieldItemCursor - 1 + player.items.length) % player.items.length;
  }
  if (isKeyPressed('ArrowDown') || isKeyPressed('s')) {
    fieldItemCursor = (fieldItemCursor + 1) % player.items.length;
  }
  if (fieldItemCursor !== prevFi) playSE('cursor');
  if (isConfirmPressed()) {
    const inv = player.items[fieldItemCursor];
    const item = ITEMS[inv.id];
    if (item.type === 'heal') {
      removeItem(inv.id, 1);
      playSE('heal');
      healPlayer(item.power);
      showMessage(`${item.name}をつかった！ HPが ${item.power} かいふくした！`);
      gameState = 'field';
    } else if (item.type === 'warp') {
      removeItem(inv.id, 1);
      playSE('confirm');
      warpToCastle();
      showMessage('しろに もどった！');
      gameState = 'field';
    } else {
      playSE('miss');
      showMessage('ここでは つかえない');
    }
  }
  if (isCancelPressed()) {
    playSE('cancel');
    gameState = 'field_menu';
  }
}

function renderFieldItem(buf) {
  drawBox(buf, 2, 2, 30, player.items.length + 2, '#fff', '#008');
  for (let i = 0; i < player.items.length; i++) {
    const inv = player.items[i];
    const item = ITEMS[inv.id];
    const prefix = i === fieldItemCursor ? '>' : ' ';
    drawText(buf, 4, 3 + i, `${prefix}${item.name} x${inv.qty}`, '#fff', '#008');
  }
}

// Equipment menu
let equipMenuCursor = 0;
let equipSelectCursor = 0;
let equipSelectMode = false;

function updateEquipMenu() {
  if (!equipSelectMode) {
    const prevEq = equipMenuCursor;
    if (isKeyPressed('ArrowUp') || isKeyPressed('w')) {
      equipMenuCursor = (equipMenuCursor - 1 + 2) % 2;
    }
    if (isKeyPressed('ArrowDown') || isKeyPressed('s')) {
      equipMenuCursor = (equipMenuCursor + 1) % 2;
    }
    if (equipMenuCursor !== prevEq) playSE('cursor');
    if (isConfirmPressed()) {
      playSE('confirm');
      equipSelectMode = true;
      equipSelectCursor = 0;
    }
    if (isCancelPressed()) {
      playSE('cancel');
      gameState = 'field_menu';
    }
  } else {
    if (equipMenuCursor === 0) {
      // Weapon select
      const owned = getOwnedWeapons();
      const prevEs = equipSelectCursor;
      if (isKeyPressed('ArrowUp') || isKeyPressed('w')) {
        equipSelectCursor = (equipSelectCursor - 1 + owned.length) % owned.length;
      }
      if (isKeyPressed('ArrowDown') || isKeyPressed('s')) {
        equipSelectCursor = (equipSelectCursor + 1) % owned.length;
      }
      if (equipSelectCursor !== prevEs) playSE('cursor');
      if (isConfirmPressed()) {
        playSE('confirm');
        equipWeapon(owned[equipSelectCursor]);
        equipSelectMode = false;
      }
    } else {
      // Armor select
      const owned = getOwnedArmors();
      const prevEs = equipSelectCursor;
      if (isKeyPressed('ArrowUp') || isKeyPressed('w')) {
        equipSelectCursor = (equipSelectCursor - 1 + owned.length) % owned.length;
      }
      if (isKeyPressed('ArrowDown') || isKeyPressed('s')) {
        equipSelectCursor = (equipSelectCursor + 1) % owned.length;
      }
      if (equipSelectCursor !== prevEs) playSE('cursor');
      if (isConfirmPressed()) {
        playSE('confirm');
        equipArmor(owned[equipSelectCursor]);
        equipSelectMode = false;
      }
    }
    if (isCancelPressed()) {
      playSE('cancel');
      equipSelectMode = false;
    }
  }
}

function getOwnedWeapons() {
  const owned = ['none'];
  if (player.flags.has_club) owned.push('club');
  if (player.flags.has_copper_sword) owned.push('copper_sword');
  if (player.flags.has_iron_sword) owned.push('iron_sword');
  if (player.flags.has_steel_sword) owned.push('steel_sword');
  if (player.flags.has_legend_sword) owned.push('legend_sword');
  return owned;
}

function getOwnedArmors() {
  const owned = ['none'];
  if (player.flags.has_cloth) owned.push('cloth');
  if (player.flags.has_leather) owned.push('leather');
  if (player.flags.has_chain) owned.push('chain');
  if (player.flags.has_iron_armor) owned.push('iron_armor');
  if (player.flags.has_legend_armor) owned.push('legend_armor');
  return owned;
}

function renderEquipMenu(buf) {
  drawBox(buf, 5, 2, 40, 12, '#fff', '#008');
  drawText(buf, 7, 3, 'そうび', '#ff0', '#008');
  const wp = equipMenuCursor === 0 && !equipSelectMode ? '>' : ' ';
  const ap = equipMenuCursor === 1 && !equipSelectMode ? '>' : ' ';
  drawText(buf, 7, 5, `${wp}ぶき: ${WEAPONS[player.weapon].name}`, '#fff', '#008');
  drawText(buf, 7, 6, `${ap}よろい: ${ARMORS[player.armor].name}`, '#fff', '#008');

  if (equipSelectMode) {
    const items = equipMenuCursor === 0 ? getOwnedWeapons() : getOwnedArmors();
    const table = equipMenuCursor === 0 ? WEAPONS : ARMORS;
    drawBox(buf, 25, 4, 25, items.length + 2, '#fff', '#006');
    for (let i = 0; i < items.length; i++) {
      const prefix = i === equipSelectCursor ? '>' : ' ';
      const stat = equipMenuCursor === 0 ? `ATK+${table[items[i]].atk}` : `DEF+${table[items[i]].def}`;
      drawText(buf, 27, 5 + i, `${prefix}${table[items[i]].name} ${stat}`, '#fff', '#006');
    }
  }

  drawText(buf, 7, 12, '[Enter]選択 [Esc]戻る', '#888', '#008');
}

// Pickup treasure
function pickupTreasure(x, y) {
  // Cave treasure - legend sword (guarded by dragon)
  if (y >= 4 && y <= 8) {
    if (!player.flags.dragon_defeated) {
      startDragonBattle();
    } else if (!player.flags.has_legend_sword) {
      player.flags.has_legend_sword = true;
      playSE('item_get');
      showMessage('でんせつのけんを てにいれた！');
    } else {
      showMessage('からっぽだった…');
    }
  }
}
