// ===== renderer.js - 80x60 Span Grid Renderer with Diff =====

let screenEl = null;
let spans = [];       // 2D array of span elements
let prevBuf = [];     // Previous frame buffer for diff

function initRenderer() {
  screenEl = document.getElementById('screen');
  screenEl.innerHTML = '';
  spans = [];
  prevBuf = [];

  for (let y = 0; y < SCREEN_H; y++) {
    spans[y] = [];
    prevBuf[y] = [];
    const row = document.createElement('div');
    row.style.height = '20px';
    row.style.lineHeight = '20px';
    for (let x = 0; x < SCREEN_W; x++) {
      const span = document.createElement('span');
      span.textContent = ' ';
      row.appendChild(span);
      spans[y][x] = span;
      prevBuf[y][x] = { ch: ' ', color: '#fff', bg: '#000' };
    }
    screenEl.appendChild(row);
  }
}

// Create empty buffer
function createBuffer() {
  const buf = [];
  for (let y = 0; y < SCREEN_H; y++) {
    buf[y] = [];
    for (let x = 0; x < SCREEN_W; x++) {
      buf[y][x] = { ch: ' ', color: '#fff', bg: '#000' };
    }
  }
  return buf;
}

// Render buffer to screen with diff
function renderBuffer(buf) {
  for (let y = 0; y < SCREEN_H; y++) {
    for (let x = 0; x < SCREEN_W; x++) {
      const cell = buf[y][x];
      const prev = prevBuf[y][x];
      if (cell.ch !== prev.ch || cell.color !== prev.color || cell.bg !== prev.bg || cell.animate !== prev.animate) {
        const span = spans[y][x];
        span.textContent = cell.ch;
        span.style.color = cell.color;
        span.style.backgroundColor = cell.bg;

        // Player bounce animation
        if (cell.animate === 'player') {
          span.style.animation = 'playerBounce 1s ease-in-out infinite';
        } else {
          span.style.animation = '';
        }

        prevBuf[y][x] = { ch: cell.ch, color: cell.color, bg: cell.bg, animate: cell.animate };
      }
    }
  }
}

// Draw text string onto buffer at position
function drawText(buf, x, y, text, color, bg) {
  color = color || '#fff';
  bg = bg || '#000';
  for (let i = 0; i < text.length; i++) {
    if (x + i >= 0 && x + i < SCREEN_W && y >= 0 && y < SCREEN_H) {
      buf[y][x + i] = { ch: text[i], color, bg };
    }
  }
}

// Draw a bordered box on buffer
function drawBox(buf, bx, by, bw, bh, color, bg) {
  color = color || '#fff';
  bg = bg || '#000';
  for (let y = by; y < by + bh && y < SCREEN_H; y++) {
    for (let x = bx; x < bx + bw && x < SCREEN_W; x++) {
      if (x < 0 || y < 0) continue;
      let ch = ' ';
      if (y === by || y === by + bh - 1) {
        if (x === bx || x === bx + bw - 1) ch = '+';
        else ch = '-';
      } else if (x === bx || x === bx + bw - 1) {
        ch = '|';
      }
      buf[y][x] = { ch, color, bg };
    }
  }
}

// Fill area with spaces
function fillRect(buf, bx, by, bw, bh, color, bg) {
  color = color || '#fff';
  bg = bg || '#000';
  for (let y = by; y < by + bh && y < SCREEN_H; y++) {
    for (let x = bx; x < bx + bw && x < SCREEN_W; x++) {
      if (x < 0 || y < 0) continue;
      buf[y][x] = { ch: ' ', color, bg };
    }
  }
}
