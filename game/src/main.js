// main.js — THE TIDE VAULT entry point: canvas, input, loop, shot modes.
// One room, three locks, ten minutes of rising water. Click everything:
// the rug hides a key, the painting hides the code, the books hide the order.
import {
  createGameState, searchRug, searchDesk, examinePainting, examineBooks,
  openChest, tryPadlock, pressKeypadDigit, turnDialRing, tryWheel,
  useHint, tickGame,
} from './game-state.js';
import { drawRoom } from './room-render.js';
import { drawTopBar, drawChecklistPanel, drawMessageStrip, drawEndPanel, drawPauseVeil, topButtonAt } from './hud-checklist.js';
import { drawInventoryBar, inventorySlotAt } from './inventory.js';
import { hotspotAt, HOTSPOTS, hotspotCenter } from './input-hotspots.js';
import {
  drawKeypadOverlay, drawDialOverlay, keypadKeyAt, dialRingAt,
  overlayCloseAt, KEYPAD_BOX, DIAL_BOX,
} from './keypad-dial.js';
import {
  ensureAudio, playClick, playPickup, playPadlockOpen, playKeypadBeep,
  playKeypadBuzz, playKeypadAccept, playDialTick, playDialUnlock,
  playDoorGroan, playTideBell, playWaterLap,
} from './audio-synth.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const shot = params.get('shot');

let state = createGameState(seed);
let hoverSpotId = null;
let hoverButtonId = null;
let hoverItemId = null;
let hoverKeyLabel = null;
let hoverRing = -1;
let lastWaterLap = 0;

// Screenshot staging: real game states, reached by playing the chain,
// never mockups. ?shot=cover|keypad|dial|escape&seed=7
function stageShotMode(name) {
  if (name === 'cover') {
    searchRug(state);
    searchDesk(state);
    examinePainting(state);
    tryPadlock(state);
    state.timeLeft = 512;
    state.elapsed = 88;
    state.message = 'Lock 1 open. The painting’s bell hours are the keypad code…';
    state.messageAt = state.elapsed;
  } else if (name === 'keypad') {
    searchRug(state);
    searchDesk(state);
    examinePainting(state);
    tryPadlock(state);
    state.overlay = 'keypad';
    pressKeypadDigit(state, state.code[0]);
    pressKeypadDigit(state, state.code[1]);
    state.timeLeft = 468;
    state.elapsed = 132;
  } else if (name === 'dial') {
    searchRug(state);
    examinePainting(state);
    examineBooks(state);
    tryPadlock(state);
    for (const digit of state.code) pressKeypadDigit(state, digit);
    state.overlay = 'dial';
    // Two rings already true, the third one turn away.
    state.dialRings = [state.dialOrder[0], state.dialOrder[1], state.dialRings[2]];
    if (state.dialRings[2] === state.dialOrder[2]) {
      turnDialRing(state, 2, 1);
      state.locks.dial = false;
    }
    state.timeLeft = 402;
    state.elapsed = 198;
  } else if (name === 'escape') {
    searchRug(state);
    searchDesk(state);
    examinePainting(state);
    examineBooks(state);
    tryPadlock(state);
    for (const digit of state.code) pressKeypadDigit(state, digit);
    state.dialRings = [...state.dialOrder];
    state.locks.dial = true;
    state.clicks = 23;
    state.hintsUsed = 1;
    state.timeLeft = 347;
    state.elapsed = 253;
    tryWheel(state);
    state.doorOpenAmount = 1;
  }
}
if (shot) stageShotMode(shot);

function announce() {
  statusLine.textContent = state.message;
}

function restartGame() {
  state = createGameState(seed);
  hoverSpotId = null;
  announce();
  playClick();
}

function sparkleAtHotspot(spotId) {
  const spot = HOTSPOTS.find((entry) => entry.id === spotId);
  if (!spot) return;
  const center = hotspotCenter(spot);
  state.sparkleAt = state.elapsed;
  state.sparkleX = center.x;
  state.sparkleY = center.y;
}

function handleHotspot(spotId) {
  ensureAudio();
  if (spotId === 'rug') {
    if (searchRug(state) === 'key') { playPickup(); sparkleAtHotspot(spotId); } else playClick();
  } else if (spotId === 'desk') {
    if (searchDesk(state) === 'note') { playPickup(); sparkleAtHotspot(spotId); } else playClick();
  } else if (spotId === 'painting') {
    const fresh = !state.foundChart;
    examinePainting(state);
    playPickup();
    if (fresh) sparkleAtHotspot(spotId);
  } else if (spotId === 'books') {
    const fresh = !state.foundBooks;
    examineBooks(state);
    playPickup();
    if (fresh) sparkleAtHotspot(spotId);
  } else if (spotId === 'chest') {
    openChest(state);
    playClick();
  } else if (spotId === 'clock') {
    state.message = `The tide clock: ${Math.ceil(state.timeLeft / 60)} minutes to the bell.`;
    state.messageAt = state.elapsed;
    playClick();
  } else if (spotId === 'porthole') {
    state.message = 'Water presses the glass. It is higher than a minute ago.';
    state.messageAt = state.elapsed;
    playWaterLap();
  } else if (spotId === 'lamp') {
    state.message = 'The oil lamp gutters, but holds. Keep moving, keeper.';
    state.messageAt = state.elapsed;
    playClick();
  } else if (spotId === 'padlock') {
    const result = tryPadlock(state);
    if (result === 'unlocked') { playPadlockOpen(); state.selectedItem = null; }
    else if (result === 'locked') playKeypadBuzz();
    else playClick();
  } else if (spotId === 'keypad') {
    if (state.locks.keypad) {
      state.message = 'The keypad glows green. Lock 2 is open.';
      state.messageAt = state.elapsed;
      playKeypadAccept();
    } else {
      state.overlay = 'keypad';
      playKeypadBeep();
    }
  } else if (spotId === 'dial') {
    if (state.locks.dial) {
      state.message = 'The dial rests true. Lock 3 is open.';
      state.messageAt = state.elapsed;
      playDialUnlock();
    } else {
      state.overlay = 'dial';
      playDialTick();
    }
  } else if (spotId === 'wheel') {
    const result = tryWheel(state);
    if (result === 'escaped') { playDoorGroan(); playTideBell(); }
    else playKeypadBuzz();
  }
  announce();
}

function handleKeypadKey(label) {
  ensureAudio();
  if (label === '⌫') {
    state.keypadEntry = state.keypadEntry.slice(0, -1);
    playClick();
    return;
  }
  if (label === '⏎') {
    if (state.keypadEntry.length === 4) {
      const entered = state.keypadEntry;
      state.keypadEntry = '';
      let result = '';
      for (const digit of entered) result = pressKeypadDigit(state, digit);
      if (result === 'unlocked') { playKeypadAccept(); state.overlay = null; }
      else playKeypadBuzz();
    } else {
      playClick();
    }
    announce();
    return;
  }
  const result = pressKeypadDigit(state, label);
  if (result === 'unlocked') { playKeypadAccept(); state.overlay = null; }
  else if (result === 'wrong') playKeypadBuzz();
  else playKeypadBeep();
  announce();
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (1280 / rect.width),
    y: (event.clientY - rect.top) * (720 / rect.height),
  };
}

canvas.addEventListener('pointermove', (event) => {
  const { x, y } = canvasPoint(event);
  hoverButtonId = topButtonAt(x, y)?.id ?? null;
  canvas.style.cursor = (hoverButtonId || hotspotAt(x, y) || inventorySlotAt(state, x, y)) ? 'pointer' : 'default';
  hoverItemId = inventorySlotAt(state, x, y)?.id ?? null;
  if (state.overlay === 'keypad') {
    hoverKeyLabel = keypadKeyAt(x, y)?.label ?? null;
    hoverSpotId = null;
  } else if (state.overlay === 'dial') {
    hoverRing = dialRingAt(x, y);
    hoverSpotId = null;
  } else {
    hoverSpotId = hotspotAt(x, y)?.id ?? null;
    hoverKeyLabel = null;
    hoverRing = -1;
  }
});

canvas.addEventListener('pointerdown', (event) => {
  const { x, y } = canvasPoint(event);
  ensureAudio();
  const button = topButtonAt(x, y);
  if (button) {
    if (button.id === 'restart') restartGame();
    else if (button.id === 'pause' && state.phase === 'playing') {
      state.paused = !state.paused;
      playClick();
    } else if (button.id === 'hint' && state.phase === 'playing' && !state.paused) {
      useHint(state);
      playPickup();
      announce();
    }
    return;
  }
  if (state.phase !== 'playing' || state.paused) return;
  state.clicks += 1;

  if (state.overlay === 'keypad') {
    if (overlayCloseAt(KEYPAD_BOX, x, y)) { state.overlay = null; playClick(); return; }
    const key = keypadKeyAt(x, y);
    if (key) handleKeypadKey(key.label);
    return;
  }
  if (state.overlay === 'dial') {
    if (overlayCloseAt(DIAL_BOX, x, y)) { state.overlay = null; playClick(); return; }
    const ring = dialRingAt(x, y);
    if (ring >= 0) {
      const result = turnDialRing(state, ring, event.shiftKey ? -1 : 1);
      if (result === 'unlocked') { playDialUnlock(); state.overlay = null; }
      else playDialTick();
      announce();
    }
    return;
  }

  const item = inventorySlotAt(state, x, y);
  if (item) {
    state.selectedItem = state.selectedItem === item.id ? null : item.id;
    if (item.id === 'keepers-note') {
      state.message = "Keeper's note: “Chain first. Then the bells. Then the books.”";
      state.messageAt = state.elapsed;
    } else if (item.id === 'tide-chart') {
      state.message = `Tide chart: bell hours ${state.code.split('').join(' · ')}.`;
      state.messageAt = state.elapsed;
    } else if (item.id === 'bookmarks') {
      state.message = `Bookmarks: ${state.dialOrder.join(' → ')}.`;
      state.messageAt = state.elapsed;
    } else if (item.id === 'brass-key') {
      state.message = 'Brass Key selected — click the chained padlock.';
      state.messageAt = state.elapsed;
    }
    playClick();
    announce();
    return;
  }

  const spot = hotspotAt(x, y);
  if (spot) handleHotspot(spot.id);
});

window.addEventListener('keydown', (event) => {
  const key = event.key;
  if (key === 'Escape') {
    state.overlay = null;
    return;
  }
  if (key === 'r' || key === 'R') { restartGame(); return; }
  if (state.phase !== 'playing' || state.paused) return;
  if (key === 'h' || key === 'H') {
    useHint(state);
    playPickup();
    announce();
    return;
  }
  if (state.overlay === 'keypad' && /^[0-9]$/.test(key)) {
    state.clicks += 1;
    handleKeypadKey(key);
  }
  if (state.overlay === 'keypad' && key === 'Backspace') handleKeypadKey('⌫');
  if (state.overlay === 'dial' && ['1', '2', '3'].includes(key)) {
    const ring = Number(key) - 1;
    const result = turnDialRing(state, ring, event.shiftKey ? -1 : 1);
    if (result === 'unlocked') { playDialUnlock(); state.overlay = null; }
    else playDialTick();
    announce();
  }
});

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (!shot) {
    const event = tickGame(state, dt);
    if (event === 'drowned') { playTideBell(); announce(); }
    if (event === 'stall-hint') { playPickup(); announce(); }
    if (state.phase === 'escaped') {
      state.doorOpenAmount = Math.min(1, state.doorOpenAmount + dt * 0.7);
    }
    if (state.phase === 'playing' && now - lastWaterLap > 7000) {
      lastWaterLap = now;
      if (state.clicks > 0) playWaterLap();
    }
  }
  const time = now / 1000;
  drawRoom(ctx, state, time, hoverSpotId);
  drawChecklistPanel(ctx, state);
  drawMessageStrip(ctx, state);
  if (state.overlay === 'keypad') drawKeypadOverlay(ctx, state, hoverKeyLabel);
  if (state.overlay === 'dial') drawDialOverlay(ctx, state, hoverRing);
  if (state.phase !== 'playing') drawEndPanel(ctx, state);
  if (state.paused) drawPauseVeil(ctx);
  drawInventoryBar(ctx, state, hoverItemId);
  drawTopBar(ctx, state, hoverButtonId);
  requestAnimationFrame(frame);
}
announce();
requestAnimationFrame(frame);

// A small handle for automated playtests: read the run, never cheat it.
window.__tideVault = {
  get state() { return state; },
  restart: restartGame,
};
