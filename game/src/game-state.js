// game-state.js — one run of THE TIDE VAULT: state, actions, win/lose.
// Pure logic with no DOM, so the Node selftest can play the whole chain.
import {
  TIDE_SECONDS, STALL_HINT_SECONDS, deriveKeypadCode, deriveDialOrder,
  checkKeypadCode, checkDialOrder, rotateDialRing, nextHint,
  locksOpenCount, computeScore,
} from './puzzles-chain.js';

export function createGameState(seed = 7) {
  return {
    seed,
    code: deriveKeypadCode(seed),
    dialOrder: deriveDialOrder(seed),
    dialRings: ['star', 'fish', 'moon'],
    keypadEntry: '',
    locks: { chain: false, keypad: false, dial: false },
    inventory: [], // {id, label}
    selectedItem: null,
    foundKey: false,
    foundNote: false,
    foundChart: false,
    foundBooks: false,
    chestOpened: false,
    timeLeft: TIDE_SECONDS,
    elapsed: 0,
    clicks: 0,
    hintsUsed: 0,
    secondsSinceProgress: 0,
    stallHintShown: false,
    overlay: null, // 'keypad' | 'dial' | null
    phase: 'playing', // 'playing' | 'escaped' | 'drowned'
    paused: false,
    message: 'The tide is rising. Three locks hold the steel door.',
    messageAt: 0,
    shakeAt: -9,
    unlockFlashAt: -9,
    doorOpenAmount: 0,
    dialTurnAt: -9,
    dialTurnRing: -1,
    lastKeyLabel: null,
    lastKeyAt: -9,
    sparkleAt: -9,
    sparkleX: 0,
    sparkleY: 0,
  };
}

function say(state, text) {
  state.message = text;
  state.messageAt = state.elapsed;
}

function progress(state) {
  state.secondsSinceProgress = 0;
  state.stallHintShown = false;
}

function addItem(state, id, label) {
  if (!state.inventory.some((item) => item.id === id)) {
    state.inventory.push({ id, label });
  }
}

export function searchRug(state) {
  if (state.foundKey) { say(state, 'Only dust and a curl of damp wool under the rug.'); return 'empty'; }
  state.foundKey = true;
  addItem(state, 'brass-key', 'Brass Key');
  say(state, 'Under the rug: a heavy BRASS KEY, still warm from the lamp.');
  progress(state);
  return 'key';
}

export function searchDesk(state) {
  if (state.foundNote) { say(state, 'Charts, ink, a cold cup of tea. Nothing new.'); return 'empty'; }
  state.foundNote = true;
  addItem(state, 'keepers-note', "Keeper's Note");
  say(state, "Keeper's note: “Chain first. Then the bells. Then the books.”");
  progress(state);
  return 'note';
}

export function examinePainting(state) {
  if (!state.foundChart) {
    state.foundChart = true;
    addItem(state, 'tide-chart', 'Tide Chart');
    progress(state);
  }
  say(state, `In the painted waves, four bell hours: ${state.code.split('').join(' · ')}.`);
  return 'chart';
}

export function examineBooks(state) {
  if (!state.foundBooks) {
    state.foundBooks = true;
    addItem(state, 'bookmarks', 'Bookmarks');
    progress(state);
  }
  say(state, `Three bookmarked spines, left to right: ${state.dialOrder.join(' → ')}.`);
  return 'books';
}

export function openChest(state) {
  if (state.chestOpened) { say(state, 'The chest holds spare lamp oil and old rope.'); return 'empty'; }
  state.chestOpened = true;
  say(state, 'Inside the chest: lamp oil, rope — and courage. (No lock here.)');
  return 'chest';
}

export function tryPadlock(state) {
  if (state.locks.chain) { say(state, 'The chain hangs open, dripping.'); return 'open'; }
  if (!state.foundKey) {
    state.shakeAt = state.elapsed;
    say(state, 'A brass padlock on a heavy chain. It wants a key.');
    return 'locked';
  }
  state.locks.chain = true;
  state.unlockFlashAt = state.elapsed;
  say(state, 'CLICK. The padlock springs open — LOCK 1 of 3 released!');
  progress(state);
  return 'unlocked';
}

export function pressKeypadDigit(state, digit) {
  state.lastKeyLabel = String(digit);
  state.lastKeyAt = state.elapsed;
  if (state.locks.keypad) return 'open';
  if (state.keypadEntry.length >= 4) state.keypadEntry = '';
  state.keypadEntry += String(digit);
  if (state.keypadEntry.length < 4) return 'typing';
  if (checkKeypadCode(state.keypadEntry, state.code)) {
    state.locks.keypad = true;
    state.unlockFlashAt = state.elapsed;
    say(state, 'The keypad chirps green — LOCK 2 of 3 released!');
    progress(state);
    return 'unlocked';
  }
  state.keypadEntry = '';
  state.shakeAt = state.elapsed;
  say(state, 'BUZZ. Wrong bell hours — the keypad clears.');
  return 'wrong';
}

export function turnDialRing(state, ringIndex, direction = 1) {
  if (state.locks.dial) return 'open';
  state.dialRings = rotateDialRing(state.dialRings, ringIndex, direction);
  state.dialTurnAt = state.elapsed;
  state.dialTurnRing = ringIndex;
  if (checkDialOrder(state.dialRings, state.dialOrder)) {
    state.locks.dial = true;
    state.unlockFlashAt = state.elapsed;
    say(state, 'Deep inside the door, bolts slide — LOCK 3 of 3 released!');
    progress(state);
    return 'unlocked';
  }
  return 'turned';
}

export function tryWheel(state) {
  const open = locksOpenCount(state.locks);
  if (open < 3) {
    state.shakeAt = state.elapsed;
    say(state, `The great wheel will not budge: ${open} of 3 locks open.`);
    return 'locked';
  }
  state.phase = 'escaped';
  say(state, 'The steel door swings wide. Salt air — you are free!');
  return 'escaped';
}

export function useHint(state) {
  state.hintsUsed += 1;
  state.secondsSinceProgress = 0;
  say(state, `Hint: ${nextHint(state)}`);
  return state.message;
}

// Advance time; returns 'drowned' | 'stall-hint' | null for the caller.
export function tickGame(state, dt) {
  if (state.phase !== 'playing' || state.paused) return null;
  state.elapsed += dt;
  state.timeLeft = Math.max(0, state.timeLeft - dt);
  state.secondsSinceProgress += dt;
  if (state.locks.chain && state.locks.keypad && state.locks.dial) {
    state.doorOpenAmount = Math.min(1, state.doorOpenAmount + dt * 0.5);
  }
  if (state.phase === 'escaped') {
    state.doorOpenAmount = Math.min(1, state.doorOpenAmount + dt);
  }
  if (state.timeLeft <= 0) {
    state.phase = 'drowned';
    say(state, 'The tide bell tolls. Water takes the study…');
    return 'drowned';
  }
  if (state.secondsSinceProgress >= STALL_HINT_SECONDS && !state.stallHintShown) {
    state.stallHintShown = true;
    state.hintsUsed += 1;
    say(state, `The lamp gutters a hint: ${nextHint(state)}`);
    return 'stall-hint';
  }
  return null;
}

export function finalScore(state) {
  return computeScore(state);
}

export function checklistItems(state) {
  return [
    { label: 'Find the brass key', done: state.foundKey },
    { label: '1 · Chain padlock', done: state.locks.chain },
    { label: '2 · Tide keypad', done: state.locks.keypad },
    { label: '3 · Symbol dial', done: state.locks.dial },
    { label: 'Spin the wheel & escape', done: state.phase === 'escaped' },
  ];
}
