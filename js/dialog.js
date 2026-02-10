// ===== dialog.js - Message Display with Typewriter Effect =====

let messageQueue = [];
let currentMessage = '';
let messageDisplayed = '';
let messageCharIndex = 0;
let messageTimer = 0;
const TYPE_SPEED = 2; // frames per char
let messageCallback = null;
let previousState = 'field';
let _nextMessageCalled = false;

// Show a message (can queue multiple)
function showMessage(text, callback) {
  if (gameState !== 'message') {
    previousState = gameState;
  }
  messageQueue.push({ text, callback: callback || null });
  if (gameState !== 'message') {
    nextMessage();
  }
}

// Show multiple messages in sequence
function showMessages(texts, callback) {
  if (gameState !== 'message') {
    previousState = gameState;
  }
  for (let i = 0; i < texts.length; i++) {
    const cb = i === texts.length - 1 ? callback : null;
    messageQueue.push({ text: texts[i], callback: cb });
  }
  if (gameState !== 'message') {
    nextMessage();
  }
}

function nextMessage() {
  _nextMessageCalled = true;
  if (messageQueue.length === 0) {
    // Only restore if callback didn't already change state
    if (gameState === 'message') {
      gameState = previousState;
    }
    return;
  }
  const msg = messageQueue.shift();
  currentMessage = msg.text;
  messageCallback = msg.callback;
  messageDisplayed = '';
  messageCharIndex = 0;
  messageTimer = 0;
  gameState = 'message';
}

function updateMessage() {
  if (messageCharIndex < currentMessage.length) {
    messageTimer++;
    if (messageTimer >= TYPE_SPEED) {
      messageTimer = 0;
      messageDisplayed += currentMessage[messageCharIndex];
      messageCharIndex++;
    }
    // Skip to end on confirm
    if (isConfirmPressed()) {
      messageDisplayed = currentMessage;
      messageCharIndex = currentMessage.length;
    }
  } else {
    // Message complete, wait for confirm
    if (isConfirmPressed()) {
      playSE('confirm');
      if (messageCallback) {
        _nextMessageCalled = false;
        const cb = messageCallback;
        messageCallback = null;
        cb();
        if (_nextMessageCalled) return;
      }
      nextMessage();
    }
  }
}

function renderMessage(buf) {
  const boxH = 5;
  const boxY = SCREEN_H - boxH - 1;
  drawBox(buf, 2, boxY, SCREEN_W - 4, boxH, '#fff', '#008');

  // Word wrap the displayed message
  const maxW = SCREEN_W - 10;
  let line = '';
  let lineY = 0;
  for (let i = 0; i < messageDisplayed.length; i++) {
    line += messageDisplayed[i];
    if (line.length >= maxW || messageDisplayed[i] === '\n') {
      drawText(buf, 4, boxY + 1 + lineY, line.replace('\n', ''), '#fff', '#008');
      line = '';
      lineY++;
      if (lineY >= boxH - 2) break;
    }
  }
  if (line.length > 0 && lineY < boxH - 2) {
    drawText(buf, 4, boxY + 1 + lineY, line, '#fff', '#008');
  }

  // Show prompt if message is complete
  if (messageCharIndex >= currentMessage.length) {
    drawText(buf, SCREEN_W - 8, boxY + boxH - 2, '▼', '#ff0', '#008');
  }
}
