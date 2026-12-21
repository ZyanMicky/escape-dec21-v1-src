// selftest.mjs — proves THE TIDE VAULT's title numbers and full chain.
// Run: node tests/selftest.mjs   (exits non-zero on any failure)
import assert from 'node:assert/strict';
import {
  LOCK_COUNT, KEYPAD_DIGITS, DIAL_RINGS, TIDE_SECONDS, STALL_HINT_SECONDS,
  deriveKeypadCode, deriveDialOrder, checkKeypadCode, checkDialOrder,
} from '../game/src/puzzles-chain.js';
import {
  createGameState, searchRug, searchDesk, examinePainting, examineBooks,
  tryPadlock, pressKeypadDigit, turnDialRing, tryWheel, useHint,
  tickGame, finalScore, checklistItems,
} from '../game/src/game-state.js';

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
}

// Title numbers: "3 locks, 1 brass key, a 4-digit tide keypad,
// a 3-ring symbol dial, rising water in 10 minutes".
check('title numbers are real: 3 locks, 4 keypad digits, 3 dial rings, 10 minutes', () => {
  assert.equal(LOCK_COUNT, 3);
  assert.equal(KEYPAD_DIGITS, 4);
  assert.equal(DIAL_RINGS, 3);
  assert.equal(TIDE_SECONDS, 600);
});

check('seed 7 is deterministic: code 1629, dial fish-wave-star', () => {
  assert.equal(deriveKeypadCode(7), '1629');
  assert.deepEqual(deriveDialOrder(7), ['fish', 'wave', 'star']);
  assert.equal(deriveKeypadCode(7), deriveKeypadCode(7));
});

check('every seed gives 4 distinct digits and 3 distinct symbols', () => {
  for (let seed = 1; seed <= 200; seed += 1) {
    const code = deriveKeypadCode(seed);
    assert.match(code, /^[1-9]{4}$/);
    assert.equal(new Set(code).size, 4);
    assert.equal(new Set(deriveDialOrder(seed)).size, 3);
  }
});

check('padlock refuses without the key, opens with it (lock 1)', () => {
  const s = createGameState(7);
  assert.equal(tryPadlock(s), 'locked');
  assert.equal(s.locks.chain, false);
  assert.equal(searchRug(s), 'key');
  assert.ok(s.inventory.some((i) => i.id === 'brass-key'));
  assert.equal(tryPadlock(s), 'unlocked');
  assert.equal(s.locks.chain, true);
});

check('keypad rejects a wrong code and accepts the painted bells (lock 2)', () => {
  const s = createGameState(7);
  examinePainting(s);
  assert.ok(s.inventory.some((i) => i.id === 'tide-chart'));
  let result = '';
  for (const d of '9999') result = pressKeypadDigit(s, d);
  assert.equal(result, 'wrong');
  assert.equal(s.locks.keypad, false);
  assert.equal(s.keypadEntry, '');
  for (const d of s.code) result = pressKeypadDigit(s, d);
  assert.equal(result, 'unlocked');
  assert.equal(checkKeypadCode(s.code, s.code), true);
});

check('dial turns ring by ring to the book order (lock 3)', () => {
  const s = createGameState(7);
  examineBooks(s);
  assert.ok(s.inventory.some((i) => i.id === 'bookmarks'));
  let guard = 0;
  while (!s.locks.dial && guard < 40) {
    for (let ring = 0; ring < 3; ring += 1) {
      while (s.dialRings[ring] !== s.dialOrder[ring]) turnDialRing(s, ring, 1);
    }
    guard += 1;
  }
  assert.equal(s.locks.dial, true);
  assert.equal(checkDialOrder(s.dialRings, s.dialOrder), true);
});

check('the whole chain escapes: key, code, dial, wheel', () => {
  const s = createGameState(7);
  assert.equal(tryWheel(s), 'locked');
  searchRug(s);
  searchDesk(s);
  tryPadlock(s);
  examinePainting(s);
  for (const d of s.code) pressKeypadDigit(s, d);
  examineBooks(s);
  for (let ring = 0; ring < 3; ring += 1) {
    while (!s.locks.dial && s.dialRings[ring] !== s.dialOrder[ring]) turnDialRing(s, ring, 1);
  }
  assert.deepEqual(
    checklistItems(s).map((i) => i.done),
    [true, true, true, true, false],
  );
  assert.equal(tryWheel(s), 'escaped');
  assert.equal(s.phase, 'escaped');
  assert.ok(finalScore(s) > 1000);
});

check('hint names the next step and is counted', () => {
  const s = createGameState(7);
  const hint = useHint(s);
  assert.match(hint, /rug/);
  assert.equal(s.hintsUsed, 1);
  searchRug(s);
  assert.match(useHint(s), /padlock/);
});

check('a stall of 45 seconds earns exactly one automatic hint', () => {
  const s = createGameState(7);
  assert.equal(tickGame(s, STALL_HINT_SECONDS - 1), null);
  assert.equal(tickGame(s, 2), 'stall-hint');
  assert.equal(s.hintsUsed, 1);
  assert.equal(tickGame(s, 10), null);
});

check('the tide wins when the ten minutes run out', () => {
  const s = createGameState(7);
  searchRug(s); // progress resets the stall clock, not the tide
  let event = null;
  for (let t = 0; t < TIDE_SECONDS && event !== 'drowned'; t += 30) {
    s.secondsSinceProgress = 0;
    event = tickGame(s, 30);
  }
  assert.equal(event, 'drowned');
  assert.equal(s.phase, 'drowned');
  assert.equal(s.timeLeft, 0);
});

check('pause freezes the tide', () => {
  const s = createGameState(7);
  s.paused = true;
  assert.equal(tickGame(s, 120), null);
  assert.equal(s.timeLeft, TIDE_SECONDS);
});

console.log(`\nselftest: ${passed} checks passed — THE TIDE VAULT chain is completable.`);
