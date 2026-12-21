// keypad-dial.js — the two big lock overlays: tide keypad and symbol dial.
// Each overlay keeps its clue beside it, the way a keeper would work:
// the painted bell hours next to the keys, the book order next to the rings.
import { SYMBOLS, SYMBOL_GLYPHS } from './puzzles-chain.js';

export const KEYPAD_BOX = { x: 430, y: 92, w: 420, h: 500 };
export const DIAL_BOX = { x: 330, y: 92, w: 620, h: 500 };
export const OVERLAY_CLOSE = { x: 0, y: 0, w: 46, h: 46 }; // offset per box

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawOverlayShell(ctx, box, title, subtitle) {
  ctx.fillStyle = 'rgba(3,14,19,0.72)';
  ctx.fillRect(0, 54, 1280, 588);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.75)';
  ctx.shadowBlur = 34;
  roundedRect(ctx, box.x, box.y, box.w, box.h, 22);
  ctx.fillStyle = '#0d2730';
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 3.4;
  roundedRect(ctx, box.x, box.y, box.w, box.h, 22); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(title, box.x + box.w / 2, box.y + 52);
  ctx.fillStyle = '#9fc4c9';
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillText(subtitle, box.x + box.w / 2, box.y + 80);
  // Close cross.
  const cx = box.x + box.w - 34; const cy = box.y + 34;
  ctx.fillStyle = '#7a2e35';
  ctx.beginPath(); ctx.arc(cx, cy, 19, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('✕', cx, cy + 7);
}

export function overlayCloseAt(box, px, py) {
  const cx = box.x + box.w - 34; const cy = box.y + 34;
  return (px - cx) ** 2 + (py - cy) ** 2 <= 24 ** 2;
}

// --- Keypad -------------------------------------------------------------
export function keypadKeyRects() {
  const keys = [];
  const labels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '⏎'];
  labels.forEach((label, i) => {
    keys.push({
      label,
      x: KEYPAD_BOX.x + 62 + (i % 3) * 104,
      y: KEYPAD_BOX.y + 222 + Math.floor(i / 3) * 62,
      w: 92,
      h: 52,
    });
  });
  return keys;
}

export function keypadKeyAt(px, py) {
  return keypadKeyRects().find((k) => px >= k.x && px <= k.x + k.w && py >= k.y && py <= k.y + k.h) ?? null;
}

export function drawKeypadOverlay(ctx, state, hoverLabel) {
  const box = KEYPAD_BOX;
  drawOverlayShell(ctx, box, 'LOCK 2 · KEYPAD', 'the tide keypad — four bell hours, painted in the waves');

  // The clue, copied from the painting, beside the keys in spirit:
  // four wave crests each carrying one bell hour.
  ctx.textAlign = 'center';
  state.code.split('').forEach((digit, i) => {
    const cx = box.x + 78 + i * 90;
    const cy = box.y + 122;
    ctx.strokeStyle = 'rgba(120,200,212,0.8)';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    for (let px = cx - 36; px <= cx + 36; px += 6) {
      const py = cy + 16 + Math.sin(px * 0.24 + i) * 5;
      if (px === cx - 36) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = state.foundChart ? '#ffe9b0' : '#5a7a82';
    ctx.font = 'bold 38px Georgia, serif';
    ctx.fillText(state.foundChart ? digit : '?', cx, cy + 8);
  });
  ctx.fillStyle = '#9fc4c9';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText(
    state.foundChart ? 'from “The Four Bells” painting' : 'examine the painting to read the bells',
    box.x + box.w / 2, box.y + 160,
  );

  // Entry display.
  const shakeAge = state.elapsed - state.shakeAt;
  const shakeX = shakeAge < 0.4 ? Math.sin(shakeAge * 60) * 7 * (1 - shakeAge / 0.4) : 0;
  for (let i = 0; i < 4; i += 1) {
    const cx = box.x + 118 + i * 62 + shakeX;
    const cy = box.y + 192;
    ctx.fillStyle = state.locks.keypad ? '#14532d' : '#0a2e2a';
    ctx.beginPath(); ctx.arc(cx, cy, 20, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = state.locks.keypad ? '#7be0ae' : '#c9973f';
    ctx.lineWidth = 2.6; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillText(state.keypadEntry[i] ?? '·', cx, cy + 10);
  }

  for (const key of keypadKeyRects()) {
    const pressed = state.lastKeyLabel === key.label && state.elapsed - state.lastKeyAt < 0.28;
    const hovered = hoverLabel === key.label || pressed;
    ctx.save();
    if (hovered) { ctx.shadowColor = 'rgba(255,209,102,0.7)'; ctx.shadowBlur = 16; }
    roundedRect(ctx, key.x, key.y, key.w, key.h, 14);
    ctx.fillStyle = hovered ? '#2a4a52' : '#16303a';
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 2.2;
    roundedRect(ctx, key.x, key.y, key.w, key.h, 14); ctx.stroke();
    ctx.fillStyle = '#f4e9c8';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText(key.label, key.x + key.w / 2, key.y + 36);
  }
  ctx.fillStyle = '#9fc4c9';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('click the keys or type 0–9 · Esc closes', box.x + box.w / 2, box.y + box.h - 16);
}

// --- Symbol dial ----------------------------------------------------------
export function dialRingCenters() {
  return [0, 1, 2].map((i) => ({ x: DIAL_BOX.x + 128 + i * 182, y: DIAL_BOX.y + 284, r: 76 }));
}

export function dialRingAt(px, py) {
  const centers = dialRingCenters();
  for (let i = 0; i < centers.length; i += 1) {
    const c = centers[i];
    if ((px - c.x) ** 2 + (py - c.y) ** 2 <= c.r ** 2) return i;
  }
  return -1;
}

export function drawDialOverlay(ctx, state, hoverRing) {
  const box = DIAL_BOX;
  drawOverlayShell(ctx, box, '☾ LOCK 3 · SYMBOL DIAL', 'three rings, as the bookmarked books remember');

  // The clue: three book spines in order, above the rings.
  const bookColors = ['#8a2432', '#14666e', '#a87a1e'];
  state.dialOrder.forEach((symbol, i) => {
    const bx = box.x + 196 + i * 84;
    const by = box.y + 100;
    ctx.fillStyle = bookColors[i];
    roundedRect(ctx, bx, by, 62, 84, 7); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = symbol === 'fish' ? 'bold 28px Georgia, serif' : 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.foundBooks ? SYMBOL_GLYPHS[symbol] : '?', bx + 31, by + 56);
    ctx.fillStyle = '#f4e9c8';
    ctx.beginPath();
    ctx.moveTo(bx + 20, by); ctx.lineTo(bx + 42, by); ctx.lineTo(bx + 42, by + 26); ctx.lineTo(bx + 31, by + 17); ctx.lineTo(bx + 20, by + 26);
    ctx.closePath(); ctx.fill();
    if (i < 2) {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 30px Georgia, serif';
      ctx.fillText('→', bx + 73, by + 52);
    }
  });
  ctx.fillStyle = '#9fc4c9';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    state.foundBooks ? `the books read ${state.dialOrder.join(' → ')}` : 'examine the bookshelf to read the order',
    box.x + box.w / 2, box.y + 198,
  );

  dialRingCenters().forEach((center, i) => {
    const symbol = state.dialRings[i];
    const correct = state.foundBooks && symbol === state.dialOrder[i];
    ctx.save();
    if (hoverRing === i) { ctx.shadowColor = 'rgba(255,209,102,0.75)'; ctx.shadowBlur = 22; }
    const ringGrad = ctx.createRadialGradient(center.x - 20, center.y - 24, 10, center.x, center.y, center.r);
    ringGrad.addColorStop(0, '#4a6a72');
    ringGrad.addColorStop(1, '#1c2b32');
    ctx.fillStyle = ringGrad;
    ctx.beginPath(); ctx.arc(center.x, center.y, center.r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = correct ? '#7be0ae' : '#c9973f';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(center.x, center.y, center.r, 0, Math.PI * 2); ctx.stroke();
    // All four symbols around the ring, the chosen one lit at the top.
    const turnAge = state.elapsed - state.dialTurnAt;
    const turnSwing = state.dialTurnRing === i && turnAge < 0.45
      ? Math.sin((turnAge / 0.45) * Math.PI) * 0.5 : 0;
    SYMBOLS.forEach((option, j) => {
      const angle = -Math.PI / 2 + (j - SYMBOLS.indexOf(symbol)) * (Math.PI / 2) - turnSwing;
      const sx = center.x + Math.cos(angle) * (center.r - 24);
      const sy = center.y + Math.sin(angle) * (center.r - 24);
      const chosen = option === symbol;
      ctx.fillStyle = chosen ? '#ffd166' : 'rgba(159,196,201,0.55)';
      ctx.font = option === 'fish' ? `bold ${chosen ? 24 : 18}px Georgia, serif` : `bold ${chosen ? 38 : 27}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText(SYMBOL_GLYPHS[option], sx, sy + (chosen ? 13 : 9));
    });
    // Pointer notch at the top.
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(center.x - 11, center.y - center.r - 4);
    ctx.lineTo(center.x + 11, center.y - center.r - 4);
    ctx.lineTo(center.x, center.y - center.r + 14);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4e9c8';
    ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText(`ring ${i + 1}: ${symbol}`, center.x, center.y + center.r + 34);
  });

  ctx.fillStyle = state.locks.dial ? '#7be0ae' : '#9fc4c9';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText(
    state.locks.dial ? '✓ BOLTS SLID — lock 3 open!' : 'click a ring to turn it · Esc closes',
    box.x + box.w / 2, box.y + box.h - 18,
  );
}
