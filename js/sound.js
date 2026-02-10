// ===== sound.js - Chiptune Sound System (Web Audio API) =====

let audioCtx = null;
let masterGain = null;
let bgmGain = null;
let seGain = null;
let isMuted = true; // Default to muted
let audioInitialized = false;

// Current BGM state
let currentBGM = null;
let bgmTimerId = null;
let bgmNoteIndex = 0;

// --- AudioContext Initialization (call on first user interaction) ---
function initAudio() {
  if (audioInitialized) return;
  audioInitialized = true;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = isMuted ? 0 : 0.3;
  masterGain.connect(audioCtx.destination);
  bgmGain = audioCtx.createGain();
  bgmGain.gain.value = 0.4;
  bgmGain.connect(masterGain);
  seGain = audioCtx.createGain();
  seGain.gain.value = 0.7;
  seGain.connect(masterGain);
}

function toggleMute() {
  if (!audioInitialized) return;
  isMuted = !isMuted;
  masterGain.gain.value = isMuted ? 0 : 0.3;
}

// --- Utility: play a tone ---
function playTone(type, freq, duration, dest, startTime, endFreq) {
  if (!audioCtx) return;
  const t = startTime || audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (endFreq !== undefined) {
    osc.frequency.linearRampToValueAtTime(endFreq, t + duration);
  }
  g.gain.setValueAtTime(0.5, t);
  g.gain.linearRampToValueAtTime(0, t + duration);
  osc.connect(g);
  g.connect(dest || seGain);
  osc.start(t);
  osc.stop(t + duration);
}

// --- Utility: play noise burst ---
function playNoise(duration, dest, startTime, lowpass) {
  if (!audioCtx) return;
  const t = startTime || audioCtx.currentTime;
  const bufSize = Math.floor(audioCtx.sampleRate * duration);
  const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  const src = audioCtx.createBufferSource();
  src.buffer = buf;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.5, t);
  g.gain.linearRampToValueAtTime(0, t + duration);
  if (lowpass) {
    const flt = audioCtx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = lowpass;
    src.connect(flt);
    flt.connect(g);
  } else {
    src.connect(g);
  }
  g.connect(dest || seGain);
  src.start(t);
  src.stop(t + duration);
}

// --- Note frequency helper ---
const NOTE_FREQ = {};
(function() {
  const names = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  for (let oct = 0; oct <= 8; oct++) {
    for (let i = 0; i < 12; i++) {
      const n = (oct - 4) * 12 + (i - 9); // semitones from A4
      NOTE_FREQ[names[i] + oct] = 440 * Math.pow(2, n / 12);
    }
  }
  // Flat aliases
  for (let oct = 0; oct <= 8; oct++) {
    NOTE_FREQ['Db' + oct] = NOTE_FREQ['C#' + oct];
    NOTE_FREQ['Eb' + oct] = NOTE_FREQ['D#' + oct];
    NOTE_FREQ['Gb' + oct] = NOTE_FREQ['F#' + oct];
    NOTE_FREQ['Ab' + oct] = NOTE_FREQ['G#' + oct];
    NOTE_FREQ['Bb' + oct] = NOTE_FREQ['A#' + oct];
  }
  // Rest
  NOTE_FREQ['R'] = 0;
})();

function noteFreq(name) {
  return NOTE_FREQ[name] || 0;
}

// ===========================
//  SE (Sound Effects)
// ===========================

function playSE(name) {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  switch (name) {
    case 'cursor': {
      playTone('square', 880, 0.03, seGain, t);
      break;
    }
    case 'confirm': {
      playTone('square', 660, 0.06, seGain, t);
      playTone('square', 880, 0.06, seGain, t + 0.06);
      break;
    }
    case 'cancel': {
      playTone('square', 440, 0.06, seGain, t);
      playTone('square', 330, 0.06, seGain, t + 0.06);
      break;
    }
    case 'walk': {
      playNoise(0.04, seGain, t, 800);
      // quieter for walk
      break;
    }
    case 'bump': {
      playNoise(0.06, seGain, t, 400);
      break;
    }
    case 'attack': {
      playNoise(0.15, seGain, t);
      playTone('sawtooth', 200, 0.15, seGain, t, 80);
      break;
    }
    case 'hit': {
      playNoise(0.12, seGain, t);
      playTone('square', 300, 0.08, seGain, t, 150);
      break;
    }
    case 'spell': {
      // sawtooth 800→200Hz with vibrato
      const osc = audioCtx.createOscillator();
      const lfo = audioCtx.createOscillator();
      const lfoGain = audioCtx.createGain();
      const g = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(800, t);
      osc.frequency.linearRampToValueAtTime(200, t + 0.3);
      lfo.type = 'sine';
      lfo.frequency.value = 20;
      lfoGain.gain.value = 30;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      g.gain.setValueAtTime(0.4, t);
      g.gain.linearRampToValueAtTime(0, t + 0.3);
      osc.connect(g);
      g.connect(seGain);
      osc.start(t);
      osc.stop(t + 0.3);
      lfo.start(t);
      lfo.stop(t + 0.3);
      break;
    }
    case 'heal': {
      // C5→E5→G5→C6 arpeggio
      const notes = ['C5','E5','G5','C6'];
      for (let i = 0; i < notes.length; i++) {
        playTone('sine', noteFreq(notes[i]), 0.12, seGain, t + i * 0.1);
      }
      break;
    }
    case 'enemy_defeat': {
      // noise descending sweep
      playNoise(0.3, seGain, t);
      playTone('square', 600, 0.3, seGain, t, 100);
      break;
    }
    case 'levelup': {
      // C4→E4→G4→C5→E5→G5 ascending arpeggio
      const notes = ['C4','E4','G4','C5','E5','G5'];
      for (let i = 0; i < notes.length; i++) {
        playTone('triangle', noteFreq(notes[i]), 0.15, seGain, t + i * 0.12);
      }
      break;
    }
    case 'item_get': {
      playTone('triangle', noteFreq('C5'), 0.1, seGain, t);
      playTone('triangle', noteFreq('G5'), 0.2, seGain, t + 0.1);
      break;
    }
    case 'buy': {
      playTone('sine', 1200, 0.06, seGain, t);
      playTone('sine', 1200, 0.06, seGain, t + 0.1);
      break;
    }
    case 'miss': {
      playTone('square', 150, 0.1, seGain, t);
      break;
    }
    case 'battle_start': {
      playTone('square', 800, 0.4, seGain, t, 200);
      playNoise(0.2, seGain, t + 0.2);
      break;
    }
    case 'victory': {
      // C5-E5-G5-C6 fanfare
      const notes = ['C5','E5','G5','C6'];
      for (let i = 0; i < notes.length; i++) {
        playTone('square', noteFreq(notes[i]), 0.2, seGain, t + i * 0.18);
      }
      break;
    }
    case 'game_over': {
      // C4-Ab3-F3-D3 descending minor
      const notes = ['C4','G#3','F3','D3'];
      for (let i = 0; i < notes.length; i++) {
        playTone('square', noteFreq(notes[i]), 0.3, seGain, t + i * 0.25);
      }
      break;
    }
  }
}

// ===========================
//  BGM Sequencer
// ===========================

const BGM_TRACKS = {
  title: {
    bpm: 120, wave: 'triangle',
    // C major, stately
    notes: [
      'C4','E4','G4','C5','G4','E4',
      'F4','A4','C5','F5','C5','A4',
      'G4','B4','D5','G5','D5','B4',
      'C4','E4','G4','C5','R','R',
      'A3','C4','E4','A4','E4','C4',
      'F3','A3','C4','F4','C4','A3',
      'G3','B3','D4','G4','D4','B3',
      'C4','E4','G4','C5','R','R',
    ],
  },
  field: {
    bpm: 112, wave: 'triangle',
    // G major, adventurous
    notes: [
      'G4','A4','B4','D5','B4','A4',
      'G4','R','E4','G4','A4','B4',
      'C5','B4','A4','G4','A4','B4',
      'D5','E5','D5','B4','A4','G4',
      'E4','G4','A4','B4','C5','D5',
      'E5','D5','C5','B4','A4','G4',
      'A4','B4','C5','D5','E5','D5',
      'B4','A4','G4','R','R','R',
    ],
  },
  battle: {
    bpm: 140, wave: 'square',
    // A minor, tense
    notes: [
      'A4','A4','R','A4','A4','R',
      'A4','C5','E5','A5','E5','C5',
      'G#4','B4','E5','G#5','E5','B4',
      'A4','C5','E5','R','E5','D5',
      'C5','B4','A4','R','A4','R',
      'F4','A4','C5','F5','C5','A4',
      'E4','G#4','B4','E5','B4','G#4',
      'A4','R','A4','R','R','R',
    ],
  },
  boss: {
    bpm: 130, wave: 'sawtooth',
    // D minor, heavy
    notes: [
      'D4','D4','R','D4','F4','R',
      'D4','A4','D5','A4','F4','D4',
      'C4','E4','G4','Bb4','G4','E4',
      'D4','F4','A4','D5','R','R',
      'Bb3','D4','F4','Bb4','F4','D4',
      'A3','C#4','E4','A4','E4','C#4',
      'D4','F4','A4','D5','F5','D5',
      'A4','F4','D4','R','R','R',
    ],
  },
  shop: {
    bpm: 126, wave: 'triangle',
    // F major, cheerful
    notes: [
      'F4','A4','C5','A4','F4','C5',
      'A4','F4','G4','Bb4','D5','Bb4',
      'C5','A4','F4','C5','A4','G4',
      'F4','R','F4','R','R','R',
      'Bb4','D5','F5','D5','Bb4','F5',
      'A4','C5','F5','C5','A4','F4',
      'G4','Bb4','D5','F5','D5','Bb4',
      'F4','A4','C5','F5','R','R',
    ],
  },
  ending: {
    bpm: 100, wave: 'triangle',
    // C major, triumphant
    notes: [
      'C4','E4','G4','C5','R','C5',
      'D5','E5','F5','E5','D5','C5',
      'G4','B4','D5','G5','R','G5',
      'F5','E5','D5','C5','B4','C5',
      'A4','C5','E5','A5','G5','E5',
      'F4','A4','C5','F5','E5','C5',
      'G4','B4','D5','G5','F5','D5',
      'C5','E5','G5','C6','R','R',
    ],
  },
};

function playBGM(trackName) {
  if (!audioCtx) return;
  if (currentBGM === trackName) return;
  stopBGM();
  currentBGM = trackName;
  bgmNoteIndex = 0;
  scheduleBGMNotes();
}

function stopBGM() {
  if (bgmTimerId !== null) {
    clearTimeout(bgmTimerId);
    bgmTimerId = null;
  }
  currentBGM = null;
}

function scheduleBGMNotes() {
  if (!currentBGM) return;
  const track = BGM_TRACKS[currentBGM];
  if (!track) return;

  const beatDur = 60 / track.bpm;
  const noteDur = beatDur * 0.8; // slight gap between notes
  const t = audioCtx.currentTime;

  // Schedule a batch of notes ahead
  const batchSize = 4;
  for (let i = 0; i < batchSize; i++) {
    const idx = (bgmNoteIndex + i) % track.notes.length;
    const noteName = track.notes[idx];
    const freq = noteFreq(noteName);
    if (freq > 0) {
      playTone(track.wave, freq, noteDur, bgmGain, t + i * beatDur);
    }
  }

  bgmNoteIndex = (bgmNoteIndex + batchSize) % track.notes.length;

  // Schedule next batch
  bgmTimerId = setTimeout(scheduleBGMNotes, batchSize * beatDur * 1000 - 50);
}
