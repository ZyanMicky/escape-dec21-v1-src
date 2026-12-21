// puzzles-chain.js — the three-lock chain of THE TIDE VAULT, pure logic.
// Lock 1: a brass key hidden under the rug opens the chained padlock.
// Lock 2: four tide-bell hours painted in the waves are the keypad code.
// Lock 3: three bookmarked volumes name the symbol-dial order.
// Everything derives from one seed, so a room is reproducible and testable.

export const SYMBOLS = ['moon', 'wave', 'star', 'fish'];
export const SYMBOL_GLYPHS = { moon: '☾', wave: '≋', star: '★', fish: '><>' };
export const LOCK_COUNT = 3;
export const KEYPAD_DIGITS = 4;
export const DIAL_RINGS = 3;
export const TIDE_SECONDS = 600; // ten minutes before the tide bell
export const STALL_HINT_SECONDS = 45;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The keypad code: four distinct tide-bell hours, each 1-9, from the seed.
export function deriveKeypadCode(seed) {
  const rand = mulberry32(seed * 7919 + 13);
  const digits = [];
  while (digits.length < KEYPAD_DIGITS) {
    const d = 1 + Math.floor(rand() * 9);
    if (!digits.includes(d)) digits.push(d);
  }
  return digits.join('');
}

// The dial order: three distinct symbols from the seed (the books' order).
export function deriveDialOrder(seed) {
  const rand = mulberry32(seed * 104729 + 7);
  const pool = [...SYMBOLS];
  const order = [];
  while (order.length < DIAL_RINGS) {
    order.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  }
  return order;
}

export function checkKeypadCode(entered, code) {
  return entered.length === KEYPAD_DIGITS && entered === code;
}

export function checkDialOrder(rings, order) {
  return rings.length === DIAL_RINGS && rings.every((s, i) => s === order[i]);
}

export function rotateDialRing(rings, ringIndex, direction = 1) {
  const next = [...rings];
  const at = SYMBOLS.indexOf(next[ringIndex]);
  next[ringIndex] = SYMBOLS[(at + direction + SYMBOLS.length) % SYMBOLS.length];
  return next;
}

// Staged hints, one chain step at a time, only for the next locked step.
export function nextHint(state) {
  if (!state.foundKey) return 'Something glints where the rug curls by the desk…';
  if (!state.locks.chain) return 'Select the Brass Key, then click the chained padlock.';
  if (!state.foundChart) return 'The tide painting hides its bell hours in plain sight.';
  if (!state.locks.keypad) return `The painted bell hours read ${state.code.split('').join(' · ')} — try the keypad.`;
  if (!state.foundBooks) return 'Three bookmarked volumes on the shelf remember an order.';
  if (!state.locks.dial) return `The books read ${state.dialOrder.join(' → ')}. Turn each dial ring.`;
  return 'All three locks are open — spin the great wheel!';
}

export function locksOpenCount(locks) {
  return [locks.chain, locks.keypad, locks.dial].filter(Boolean).length;
}

export function computeScore({ timeLeft, clicks, hintsUsed }) {
  return Math.max(100, 1000 + Math.floor(timeLeft) * 2 - clicks * 2 - hintsUsed * 50);
}
