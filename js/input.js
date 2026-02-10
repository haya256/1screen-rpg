// ===== input.js - Key Input Handling =====

const keyState = {};
const keyPressed = {}; // one-shot press detection

// Touch device detection debug info
let touchDeviceDebugInfo = {
  isTouchDevice: false,
  pointerCoarse: false,
  ontouchstart: false,
  maxTouchPoints: 0,
  windowWidth: 0,
  virtualControlsShown: false
};

function initInput() {
  document.addEventListener('keydown', (e) => {
    // Prevent default for game keys
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter','Escape','Backspace','z','x','Z','X','m','M'].includes(e.key)) {
      e.preventDefault();
    }
    // Initialize audio on first keypress
    initAudio();
    // Mute toggle
    if (e.key === 'm' || e.key === 'M') {
      toggleMute();
    }
    if (!keyState[e.key]) {
      keyPressed[e.key] = true;
    }
    keyState[e.key] = true;
  });

  document.addEventListener('keyup', (e) => {
    keyState[e.key] = false;
  });

  initVirtualButtons();
}

function initVirtualButtons() {
  // Detect touch device using multiple methods
  const pointerCoarse = matchMedia('(pointer: coarse)').matches;
  const hasOntouchstart = ('ontouchstart' in window);
  const maxTouchPoints = navigator.maxTouchPoints || 0;
  const windowWidth = window.innerWidth;
  const isTouchDevice = pointerCoarse || hasOntouchstart || maxTouchPoints > 0 || windowWidth <= 1024;

  // Store debug info
  touchDeviceDebugInfo = {
    isTouchDevice,
    pointerCoarse,
    ontouchstart: hasOntouchstart,
    maxTouchPoints,
    windowWidth,
    virtualControlsShown: false
  };

  if (!isTouchDevice) return;

  // Show virtual controls
  const virtualControls = document.getElementById('virtual-controls');
  if (virtualControls) {
    virtualControls.classList.add('show');
    virtualControls.style.display = 'flex'; // Force display
    touchDeviceDebugInfo.virtualControlsShown = true;
  }

  // Add touch event listeners to all virtual buttons
  document.querySelectorAll('#virtual-controls button').forEach(btn => {
    const key = btn.dataset.key;

    // touchstart: equivalent to keydown
    btn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      // Initialize audio on first touch
      initAudio();
      if (!keyState[key]) {
        keyPressed[key] = true;
      }
      keyState[key] = true;
      btn.classList.add('active');
    });

    // touchend: equivalent to keyup
    btn.addEventListener('touchend', (e) => {
      e.preventDefault();
      keyState[key] = false;
      btn.classList.remove('active');
    });

    // touchcancel: handle when touch is interrupted
    btn.addEventListener('touchcancel', (e) => {
      keyState[key] = false;
      btn.classList.remove('active');
    });
  });
}

// Check if key was just pressed (one-shot)
function isKeyPressed(key) {
  if (keyPressed[key]) {
    keyPressed[key] = false;
    return true;
  }
  return false;
}

// Check if key is held
function isKeyHeld(key) {
  return !!keyState[key];
}

// Clear all pressed states (call at end of frame)
function clearKeyPressed() {
  for (const k in keyPressed) {
    keyPressed[k] = false;
  }
}

// Convenience: check directional input (returns {dx, dy})
function getDirectionPressed() {
  let dx = 0, dy = 0;
  if (isKeyPressed('ArrowUp') || isKeyPressed('w') || isKeyPressed('W')) dy = -1;
  if (isKeyPressed('ArrowDown') || isKeyPressed('s') || isKeyPressed('S')) dy = 1;
  if (isKeyPressed('ArrowLeft') || isKeyPressed('a') || isKeyPressed('A')) dx = -1;
  if (isKeyPressed('ArrowRight') || isKeyPressed('d') || isKeyPressed('D')) dx = 1;
  return { dx, dy };
}

// Convenience: check directional hold (for continuous movement)
function getDirectionHeld() {
  let dx = 0, dy = 0;
  if (isKeyHeld('ArrowUp') || isKeyHeld('w') || isKeyHeld('W')) dy = -1;
  if (isKeyHeld('ArrowDown') || isKeyHeld('s') || isKeyHeld('S')) dy = 1;
  if (isKeyHeld('ArrowLeft') || isKeyHeld('a') || isKeyHeld('A')) dx = -1;
  if (isKeyHeld('ArrowRight') || isKeyHeld('d') || isKeyHeld('D')) dx = 1;
  return { dx, dy };
}

// Check confirm key (Enter or Z)
function isConfirmPressed() {
  return isKeyPressed('Enter') || isKeyPressed('z') || isKeyPressed('Z');
}

// Check cancel key (Escape, X, or Backspace)
function isCancelPressed() {
  return isKeyPressed('Escape') || isKeyPressed('x') || isKeyPressed('X') || isKeyPressed('Backspace');
}
