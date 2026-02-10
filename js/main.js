// ===== main.js - Initialization & Game Loop =====

let gameState = 'title'; // title, field, field_menu, status, field_spell, field_item, equip_menu, shop, battle, message, ending
let frameCount = 0;

// Title screen
let titleCursor = 0;
const TITLE_MENU_ITEMS = ['はじめから', 'あそびかた', 'サウンド'];

function updateTitle() {
  const prevCursor = titleCursor;
  if (isKeyPressed('ArrowUp') || isKeyPressed('w')) titleCursor = Math.max(0, titleCursor - 1);
  if (isKeyPressed('ArrowDown') || isKeyPressed('s')) titleCursor = Math.min(TITLE_MENU_ITEMS.length - 1, titleCursor + 1);
  if (titleCursor !== prevCursor) playSE('cursor');

  if (isConfirmPressed()) {
    if (titleCursor === 0) {
      playSE('confirm');
      // New game
      resetPlayer();
      parseMap();
      gameState = 'field';
      playBGM('field');
      showMessages([
        'おうさまに はなしかけよう。',
      ]);
    } else if (titleCursor === 2) {
      playSE('confirm');
      toggleMute();
    }
  }
  // Start title BGM if not already playing
  if (currentBGM !== 'title' && gameState === 'title') {
    playBGM('title');
  }
}

function renderTitle(buf) {
  fillRect(buf, 0, 0, SCREEN_W, SCREEN_H, '#fff', '#000');

  const title = [
    ' ___   _____  _____  _____  _____  _____  _   _ ',
    '|_  | |  ___||  ___||  _  ||  _  || ____|| \\ | |',
    '  | | | |__  | |    | |_| || |_| ||  _|  |  \\| |',
    '  | | |__  | | |    |    / |  ___|| |___ | |\\  |',
    '  | |  __| | | |___ | |\\ \\ | |    |  ___|| | \\ |',
    '  |_| |____| |_____||_| \\_\\|_|    |_____||_|  \\|',
  ];
  const titleY = 2;
  for (let i = 0; i < title.length; i++) {
    drawText(buf, Math.floor((SCREEN_W - title[i].length) / 2), titleY + i, title[i], '#ff0', '#000');
  }

  drawText(buf, Math.floor(SCREEN_W / 2) - 5, titleY + 7, '~ R P G ~', '#f80', '#000');

  const subtitle = 'ひとつの がめんの ぼうけん';
  drawText(buf, Math.floor((SCREEN_W - subtitle.length) / 2), titleY + 9, subtitle, '#aaa', '#000');

  const startY = titleY + 12;
  const p1 = titleCursor === 0 ? '>' : ' ';
  const p2 = titleCursor === 1 ? '>' : ' ';
  const p3 = titleCursor === 2 ? '>' : ' ';
  drawText(buf, 30, startY, p1 + 'はじめから', '#fff', '#000');
  drawText(buf, 30, startY + 2, p2 + 'あそびかた', '#fff', '#000');
  const soundStatus = isMuted ? 'OFF' : 'ON';
  drawText(buf, 30, startY + 4, p3 + 'サウンド: ' + soundStatus, '#fff', '#000');

  if (titleCursor === 1) {
    drawBox(buf, 10, startY + 6, 60, 8, '#fff', '#002');
    drawText(buf, 12, startY + 7, '矢印キー / WASD : いどう', '#fff', '#002');
    drawText(buf, 12, startY + 8, 'Enter / Z       : けってい / はなす', '#fff', '#002');
    drawText(buf, 12, startY + 9, 'Escape / X      : キャンセル / メニュー', '#fff', '#002');
    drawText(buf, 12, startY + 10, 'M               : サウンドON/OFF', '#fff', '#002');
    drawText(buf, 12, startY + 12, 'まおうを たおして おひめさまを たすけよう！', '#ff0', '#002');
  }

  // Blinking prompt
  if (Math.floor(frameCount / 30) % 2 === 0) {
    drawText(buf, Math.floor(SCREEN_W / 2) - 8, SCREEN_H - 2, 'PRESS ENTER TO START', '#888', '#000');
  }

  // Version and debug info
  drawText(buf, 1, SCREEN_H - 1, GAME_VERSION, '#666', '#000');

  // Touch device debug info (right side)
  const debugInfo = `Touch:${touchDeviceDebugInfo.isTouchDevice ? 'Y' : 'N'} ` +
                    `PC:${touchDeviceDebugInfo.pointerCoarse ? 'Y' : 'N'} ` +
                    `TS:${touchDeviceDebugInfo.ontouchstart ? 'Y' : 'N'} ` +
                    `TP:${touchDeviceDebugInfo.maxTouchPoints} ` +
                    `W:${touchDeviceDebugInfo.windowWidth} ` +
                    `VC:${touchDeviceDebugInfo.virtualControlsShown ? 'Y' : 'N'}`;
  drawText(buf, SCREEN_W - debugInfo.length - 1, SCREEN_H - 1, debugInfo, '#666', '#000');
}

// Ending screen
let endingTimer = 0;

function updateEnding() {
  endingTimer++;
  if (endingTimer > 60 && isConfirmPressed()) {
    gameState = 'title';
    endingTimer = 0;
    playBGM('title');
  }
}

function renderEnding(buf) {
  fillRect(buf, 0, 0, SCREEN_W, SCREEN_H, '#fff', '#000');

  const msgs = [
    'おめでとう！',
    '',
    'ゆうしゃは まおうを たおし',
    'おひめさまを たすけだした！',
    '',
    'せかいに へいわが もどった…',
    '',
    '- THE END -',
    '',
    `さいしゅうレベル: ${player.level}`,
    'おつかれさまでした！',
  ];

  const startY = 4;
  for (let i = 0; i < msgs.length; i++) {
    const color = msgs[i] === '- THE END -' ? '#ff0' : '#fff';
    drawText(buf, Math.floor((SCREEN_W - msgs[i].length) / 2), startY + i * 2, msgs[i], color, '#000');
  }

  if (endingTimer > 60 && Math.floor(frameCount / 30) % 2 === 0) {
    drawText(buf, Math.floor(SCREEN_W / 2) - 8, SCREEN_H - 2, 'PRESS ENTER', '#888', '#000');
  }
}

// HUD overlay for field
function renderHUD(buf) {
  // Bottom status bar
  const y = SCREEN_H - 1;
  for (let x = 0; x < SCREEN_W; x++) {
    buf[y][x] = { ch: ' ', color: '#fff', bg: '#004' };
  }
  drawText(buf, 1, y, `Lv:${player.level}`, '#fff', '#004');
  drawText(buf, 8, y, `HP:${player.hp}/${player.maxHp}`, player.hp < player.maxHp * 0.3 ? '#f44' : '#0f0', '#004');
  drawText(buf, 22, y, `MP:${player.mp}/${player.maxMp}`, '#88f', '#004');
  drawText(buf, 36, y, `G:${player.gold}`, '#ff0', '#004');
  drawText(buf, 48, y, `EXP:${player.exp}`, '#fff', '#004');
  const zoneName = getZone(player.y);
  drawText(buf, 62, y, zoneName ? zoneName.name : '', '#aaa', '#004');
  if (isMuted) drawText(buf, 75, y, 'MUTE', '#f44', '#004');
}

// Main update
function update() {
  switch (gameState) {
    case 'title': updateTitle(); break;
    case 'field': updateField(); break;
    case 'field_menu': updateFieldMenu(); break;
    case 'status': updateStatus(); break;
    case 'field_spell': updateFieldSpell(); break;
    case 'field_item': updateFieldItem(); break;
    case 'equip_menu': updateEquipMenu(); break;
    case 'shop': updateShop(); break;
    case 'battle': updateBattle(); break;
    case 'message': updateMessage(); break;
    case 'ending': updateEnding(); break;
  }
}

// Main render
function render() {
  const buf = createBuffer();

  switch (gameState) {
    case 'title':
      renderTitle(buf);
      break;
    case 'field':
      renderMap(buf, player.x, player.y);
      renderHUD(buf);
      break;
    case 'field_menu':
      renderMap(buf, player.x, player.y);
      renderHUD(buf);
      renderFieldMenu(buf);
      break;
    case 'status':
      renderMap(buf, player.x, player.y);
      renderHUD(buf);
      renderStatus(buf);
      break;
    case 'field_spell':
      renderMap(buf, player.x, player.y);
      renderHUD(buf);
      renderFieldSpell(buf);
      break;
    case 'field_item':
      renderMap(buf, player.x, player.y);
      renderHUD(buf);
      renderFieldItem(buf);
      break;
    case 'equip_menu':
      renderMap(buf, player.x, player.y);
      renderHUD(buf);
      renderEquipMenu(buf);
      break;
    case 'shop':
      renderMap(buf, player.x, player.y);
      renderHUD(buf);
      renderShop(buf);
      break;
    case 'battle':
      renderBattle(buf);
      break;
    case 'message':
      // Render underlying state
      if (previousState === 'battle') {
        renderBattle(buf);
      } else {
        renderMap(buf, player.x, player.y);
        renderHUD(buf);
      }
      renderMessage(buf);
      break;
    case 'ending':
      renderEnding(buf);
      break;
  }

  renderBuffer(buf);
}

// Game loop
function gameLoop() {
  frameCount++;
  update();
  render();
  clearKeyPressed();
  requestAnimationFrame(gameLoop);
}

// Initialize
function init() {
  initRenderer();
  initInput();
  parseMap();
  gameLoop();
}

window.addEventListener('DOMContentLoaded', init);
