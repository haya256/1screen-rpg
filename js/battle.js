// ===== battle.js - Battle System (Logic + Rendering + Menu) =====

let battleEnemy = null;
let battleEnemyHp = 0;
let battleState = 'menu';  // menu, spell, item, player_attack, enemy_attack, result, run
let battleCursor = 0;
let battleSpellCursor = 0;
let battleItemCursor = 0;
let battleMessages = [];
let battleMessageIndex = 0;
let battleMessageSE = []; // SE to play when each message appears
let battleResult = null; // 'win', 'lose', 'run'
let battleRewards = null;
let battleEnemyId = '';

function startBattle(enemyId) {
  battleEnemyId = enemyId;
  battleEnemy = { ...ENEMIES[enemyId] };
  battleEnemyHp = battleEnemy.hp;
  battleState = 'menu';
  battleCursor = 0;
  battleMessages = [];
  battleMessageIndex = 0;
  battleResult = null;
  battleRewards = null;
  gameState = 'battle';
  playSE('battle_start');
  playBGM(battleEnemy.isBoss ? 'boss' : 'battle');
  addBattleMessage(`${battleEnemy.name}が あらわれた！`);
}

function addBattleMessage(text, se) {
  battleMessages.push(text);
  battleMessageSE.push(se || null);
}

function clearBattleMessages() {
  battleMessages = [];
  battleMessageSE = [];
  battleMessageIndex = 0;
}

function updateBattle() {
  // If showing messages, wait for confirm
  if (battleMessageIndex < battleMessages.length) {
    // Play SE for current message (only once)
    if (battleMessageIndex < battleMessageSE.length && battleMessageSE[battleMessageIndex]) {
      const se = battleMessageSE[battleMessageIndex];
      battleMessageSE[battleMessageIndex] = null; // prevent repeat
      playSE(se);
    }
    if (isConfirmPressed()) {
      battleMessageIndex++;
      if (battleMessageIndex >= battleMessages.length) {
        // All messages shown
        if (battleResult === 'win') {
          onBattleWin();
          return;
        } else if (battleResult === 'lose') {
          onBattleLose();
          return;
        } else if (battleResult === 'run') {
          gameState = 'field';
          playBGM('field');
          return;
        } else if (battleState === 'enemy_attack') {
          // Enemy finished, back to menu
          battleState = 'menu';
          clearBattleMessages();
        } else if (battleState === 'player_attack') {
          // Player finished, enemy turn
          enemyTurn();
        }
      }
    }
    return;
  }

  switch (battleState) {
    case 'menu': updateBattleMenu(); break;
    case 'spell': updateBattleSpell(); break;
    case 'item': updateBattleItem(); break;
  }
}

const BATTLE_COMMANDS = ['たたかう', 'じゅもん', 'どうぐ', 'にげる'];

function updateBattleMenu() {
  const prev = battleCursor;
  if (isKeyPressed('ArrowUp') || isKeyPressed('w')) battleCursor = (battleCursor - 1 + 4) % 4;
  if (isKeyPressed('ArrowDown') || isKeyPressed('s')) battleCursor = (battleCursor + 1) % 4;
  if (isKeyPressed('ArrowLeft') || isKeyPressed('a')) battleCursor = (battleCursor - 2 + 4) % 4;
  if (isKeyPressed('ArrowRight') || isKeyPressed('d')) battleCursor = (battleCursor + 2) % 4;
  if (battleCursor !== prev) playSE('cursor');

  if (isConfirmPressed()) {
    playSE('confirm');
    clearBattleMessages();
    switch (battleCursor) {
      case 0: playerAttack(); break;
      case 1: openBattleSpell(); break;
      case 2: openBattleItem(); break;
      case 3: tryRun(); break;
    }
  }
}

function playerAttack() {
  battleState = 'player_attack';
  playSE('attack');
  const atk = getPlayerAtk();
  const def = battleEnemy.def;
  const dmg = calcDamage(atk, def);
  battleEnemyHp -= dmg;
  addBattleMessage(`ゆうしゃの こうげき！\n${battleEnemy.name}に ${dmg}の ダメージ！`);

  if (battleEnemyHp <= 0) {
    battleEnemyHp = 0;
    playSE('enemy_defeat');
    addBattleMessage(`${battleEnemy.name}を たおした！`);
    battleResult = 'win';
    battleRewards = { exp: battleEnemy.exp, gold: battleEnemy.gold };
    addBattleMessage(`${battleEnemy.exp}の けいけんちと ${battleEnemy.gold}Gを てにいれた！`);
  }
}

function enemyTurn() {
  battleState = 'enemy_attack';
  clearBattleMessages();

  // Enemy may use spell
  if (battleEnemy.spells.length > 0 && Math.random() < 0.3) {
    const spellId = battleEnemy.spells[Math.floor(Math.random() * battleEnemy.spells.length)];
    const spell = SPELLS[spellId];
    if (spell.type === 'heal' && battleEnemyHp < battleEnemy.hp * 0.5) {
      const healed = Math.min(spell.power, battleEnemy.hp - battleEnemyHp);
      battleEnemyHp = Math.min(battleEnemy.hp, battleEnemyHp + spell.power);
      addBattleMessage(`${battleEnemy.name}は ${spell.name}を となえた！\nHPが ${healed} かいふくした！`, 'heal');
      return;
    } else if (spell.type === 'attack') {
      const dmg = Math.max(1, spell.power - Math.floor(getPlayerDef() / 4) + Math.floor(Math.random() * 8));
      player.hp -= dmg;
      addBattleMessage(`${battleEnemy.name}は ${spell.name}を となえた！\nゆうしゃに ${dmg}の ダメージ！`, 'spell');
      if (player.hp <= 0) {
        player.hp = 0;
        battleResult = 'lose';
        addBattleMessage('ゆうしゃは たおれた…');
      }
      return;
    }
  }

  // Normal attack
  const atk = battleEnemy.atk;
  const def = getPlayerDef();
  const dmg = calcDamage(atk, def);
  player.hp -= dmg;
  addBattleMessage(`${battleEnemy.name}の こうげき！\nゆうしゃに ${dmg}の ダメージ！`, 'hit');

  if (player.hp <= 0) {
    player.hp = 0;
    battleResult = 'lose';
    addBattleMessage('ゆうしゃは たおれた…');
  }
}

// Spell menu in battle
function openBattleSpell() {
  if (player.spells.length === 0) {
    addBattleMessage('じゅもんを おぼえていない！');
    battleState = 'player_attack'; // show message then back to menu
    return;
  }
  battleState = 'spell';
  battleSpellCursor = 0;
}

function updateBattleSpell() {
  const prevSp = battleSpellCursor;
  if (isKeyPressed('ArrowUp') || isKeyPressed('w')) battleSpellCursor = (battleSpellCursor - 1 + player.spells.length) % player.spells.length;
  if (isKeyPressed('ArrowDown') || isKeyPressed('s')) battleSpellCursor = (battleSpellCursor + 1) % player.spells.length;
  if (battleSpellCursor !== prevSp) playSE('cursor');

  if (isConfirmPressed()) {
    const spellId = player.spells[battleSpellCursor];
    const spell = SPELLS[spellId];
    if (player.mp < spell.mp) {
      playSE('miss');
      clearBattleMessages();
      addBattleMessage('MPが たりない！');
      battleState = 'menu';
      return;
    }
    player.mp -= spell.mp;
    clearBattleMessages();

    if (spell.type === 'attack') {
      playSE('spell');
      const dmg = Math.max(1, spell.power + Math.floor(Math.random() * 10) - Math.floor(battleEnemy.def / 4));
      battleEnemyHp -= dmg;
      addBattleMessage(`ゆうしゃは ${spell.name}を となえた！\n${battleEnemy.name}に ${dmg}の ダメージ！`);
      battleState = 'player_attack';

      if (battleEnemyHp <= 0) {
        battleEnemyHp = 0;
        playSE('enemy_defeat');
        addBattleMessage(`${battleEnemy.name}を たおした！`);
        battleResult = 'win';
        battleRewards = { exp: battleEnemy.exp, gold: battleEnemy.gold };
        addBattleMessage(`${battleEnemy.exp}の けいけんちと ${battleEnemy.gold}Gを てにいれた！`);
      }
    } else if (spell.type === 'heal') {
      playSE('heal');
      healPlayer(spell.power);
      addBattleMessage(`ゆうしゃは ${spell.name}を となえた！\nHPが ${spell.power} かいふくした！`);
      battleState = 'player_attack';
    }
  }

  if (isCancelPressed()) {
    playSE('cancel');
    battleState = 'menu';
  }
}

// Item menu in battle
function openBattleItem() {
  const usable = player.items.filter(i => ITEMS[i.id].type === 'heal');
  if (usable.length === 0) {
    clearBattleMessages();
    addBattleMessage('つかえる どうぐがない！');
    battleState = 'player_attack';
    return;
  }
  battleState = 'item';
  battleItemCursor = 0;
}

function updateBattleItem() {
  const usable = player.items.filter(i => ITEMS[i.id].type === 'heal');
  if (usable.length === 0) { battleState = 'menu'; return; }

  const prevIt = battleItemCursor;
  if (isKeyPressed('ArrowUp') || isKeyPressed('w')) battleItemCursor = (battleItemCursor - 1 + usable.length) % usable.length;
  if (isKeyPressed('ArrowDown') || isKeyPressed('s')) battleItemCursor = (battleItemCursor + 1) % usable.length;
  if (battleItemCursor !== prevIt) playSE('cursor');

  if (isConfirmPressed()) {
    const inv = usable[battleItemCursor];
    const item = ITEMS[inv.id];
    removeItem(inv.id, 1);
    playSE('heal');
    clearBattleMessages();
    healPlayer(item.power);
    addBattleMessage(`${item.name}を つかった！\nHPが ${item.power} かいふくした！`);
    battleState = 'player_attack';
  }

  if (isCancelPressed()) {
    playSE('cancel');
    battleState = 'menu';
  }
}

// Try to run
function tryRun() {
  if (battleEnemy.isBoss) {
    addBattleMessage('にげられない！');
    battleState = 'player_attack'; // show msg then enemy turn
    return;
  }
  if (Math.random() < 0.5) {
    addBattleMessage('うまく にげきれた！');
    battleResult = 'run';
  } else {
    addBattleMessage('にげられなかった！');
    battleState = 'player_attack'; // enemy gets a turn
  }
}

// Battle win
function onBattleWin() {
  playSE('victory');
  player.gold += battleRewards.gold;
  const lvMsgs = addExp(battleRewards.exp);
  if (lvMsgs.length > 0) {
    playSE('levelup');
    showMessages(lvMsgs, () => {
      afterBattleWin();
    });
  } else {
    afterBattleWin();
  }
}

function afterBattleWin() {
  // Set field state BEFORE showMessage so previousState is correct
  gameState = 'field';
  playBGM('field');

  if (battleEnemyId === 'dragon') {
    player.flags.dragon_defeated = true;
    if (!player.flags.has_legend_armor) {
      player.flags.has_legend_armor = true;
      playSE('item_get');
      showMessage('ドラゴンは でんせつのよろいを おとした！\nでんせつのよろいを てにいれた！');
    }
  } else if (battleEnemyId === 'maou') {
    player.flags.maou_defeated = true;
    showMessage('まおうを たおした！\nおひめさまの もとへ いこう！');
  }
}

// Battle lose
function onBattleLose() {
  playSE('game_over');
  // Revive at castle with half gold
  player.hp = Math.floor(player.maxHp / 2);
  player.mp = Math.floor(player.maxMp / 2);
  player.gold = Math.floor(player.gold / 2);
  warpToCastle();
  gameState = 'field';
  playBGM('field');
  showMessage('しろに はこばれた…\nゴールドが はんぶんに なった。');
}

// Render battle screen (30-row layout)
function renderBattle(buf) {
  // Clear screen
  fillRect(buf, 0, 0, SCREEN_W, SCREEN_H, '#fff', '#000');

  // Enemy name + HP (row 0)
  drawText(buf, 2, 0, battleEnemy.name, '#ff0', '#000');
  drawText(buf, 20, 0, `HP: ${battleEnemyHp}/${battleEnemy.hp}`, '#f44', '#000');

  // Enemy ASCII art (centered, row 2-)
  const aa = ENEMY_AA[battleEnemyId] || ['???'];
  const aaStartY = 2;
  for (let i = 0; i < aa.length; i++) {
    const xOff = Math.floor((SCREEN_W - aa[i].length) / 2);
    const color = battleEnemyHp > 0 ? '#fff' : '#333';
    drawText(buf, xOff, aaStartY + i, aa[i], color, '#000');
  }

  // Message area (row 16-22)
  const msgY = 16;
  const msgH = 7;
  drawBox(buf, 2, msgY, SCREEN_W - 4, msgH, '#fff', '#004');
  if (battleMessageIndex < battleMessages.length) {
    const msg = battleMessages[battleMessageIndex];
    const lines = msg.split('\n');
    for (let i = 0; i < lines.length; i++) {
      drawText(buf, 4, msgY + 1 + i, lines[i], '#fff', '#004');
    }
    drawText(buf, SCREEN_W - 8, msgY + msgH - 2, '▼', '#ff0', '#004');
  } else if (battleState === 'menu') {
    drawText(buf, 4, msgY + 1, 'コマンド？', '#fff', '#004');
    for (let i = 0; i < BATTLE_COMMANDS.length; i++) {
      const col = i < 2 ? 0 : 1;
      const row = i % 2;
      const prefix = i === battleCursor ? '>' : ' ';
      drawText(buf, 6 + col * 20, msgY + 3 + row, prefix + BATTLE_COMMANDS[i], '#fff', '#004');
    }
  } else if (battleState === 'spell') {
    drawText(buf, 4, msgY + 1, 'じゅもん:', '#fff', '#004');
    for (let i = 0; i < player.spells.length; i++) {
      const sp = SPELLS[player.spells[i]];
      const prefix = i === battleSpellCursor ? '>' : ' ';
      drawText(buf, 6, msgY + 2 + i, `${prefix}${sp.name} MP:${sp.mp}`, '#fff', '#004');
    }
  } else if (battleState === 'item') {
    drawText(buf, 4, msgY + 1, 'どうぐ:', '#fff', '#004');
    const usable = player.items.filter(it => ITEMS[it.id].type === 'heal');
    for (let i = 0; i < usable.length; i++) {
      const item = ITEMS[usable[i].id];
      const prefix = i === battleItemCursor ? '>' : ' ';
      drawText(buf, 6, msgY + 2 + i, `${prefix}${item.name} x${usable[i].qty}`, '#fff', '#004');
    }
  }

  // Player status (row 24-29)
  const statusY = 24;
  drawBox(buf, 2, statusY, SCREEN_W - 4, 5, '#fff', '#002');
  drawText(buf, 4, statusY + 1, `ゆうしゃ Lv:${player.level}`, '#fff', '#002');
  drawText(buf, 25, statusY + 1, `HP:${player.hp}/${player.maxHp}`, player.hp < player.maxHp * 0.3 ? '#f44' : '#0f0', '#002');
  drawText(buf, 45, statusY + 1, `MP:${player.mp}/${player.maxMp}`, '#88f', '#002');
  drawText(buf, 4, statusY + 2, `ATK:${getPlayerAtk()}`, '#fff', '#002');
  drawText(buf, 20, statusY + 2, `DEF:${getPlayerDef()}`, '#fff', '#002');
}
