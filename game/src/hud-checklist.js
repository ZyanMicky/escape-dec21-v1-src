// hud-checklist.js — title bar, tide timer, objective checklist, message.
// The checklist is the room's promise: three locks, ticked off as they fall.
import { checklistItems, finalScore } from './game-state.js';
import { locksOpenCount, TIDE_SECONDS } from './puzzles-chain.js';

export const TOP_BUTTONS = [
  { id: 'hint', label: '💡 Hint (H)', x: 902, y: 9, w: 118, h: 36 },
  { id: 'pause', label: '⏸ Pause', x: 1030, y: 9, w: 104, h: 36 },
  { id: 'restart', label: '↻ Restart (R)', x: 1144, y: 9, w: 124, h: 36 },
];

export function topButtonAt(px, py) {
  return TOP_BUTTONS.find((b) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) ?? null;
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function drawTopBar(ctx, state, hoverButtonId) {
  ctx.fillStyle = '#08161b';
  ctx.fillRect(0, 0, 1280, 54);
  ctx.fillStyle = '#c9973f';
  ctx.fillRect(0, 54, 1280, 3);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText('⚓ THE TIDE VAULT', 18, 37);
  ctx.fillStyle = '#9fc4c9';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('escape the drowned lighthouse study', 330, 36);

  // Tide timer: a draining brass gauge plus the clock.
  const danger = state.timeLeft < 120;
  ctx.fillStyle = '#10242b';
  roundedRect(ctx, 648, 10, 236, 34, 8); ctx.fill();
  ctx.strokeStyle = danger ? '#e4572e' : '#c9973f'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = danger ? '#e4572e' : '#1d8a99';
  const frac = state.timeLeft / TIDE_SECONDS;
  if (frac > 0) { roundedRect(ctx, 652, 14, 232 * frac, 26, 6); ctx.fill(); }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`🌊 tide bell ${formatClock(state.timeLeft)}`, 766, 34);

  for (const button of TOP_BUTTONS) {
    roundedRect(ctx, button.x, button.y, button.w, button.h, 8);
    ctx.fillStyle = hoverButtonId === button.id ? '#2a4a52' : '#16303a';
    ctx.fill();
    ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#f4e9c8';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(button.label, button.x + button.w / 2, button.y + 23);
  }
}

export function drawChecklistPanel(ctx, state) {
  const x = 16; const y = 70; const w = 262; const h = 226;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 14;
  roundedRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = 'rgba(8,24,30,0.92)';
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 2.4;
  roundedRect(ctx, x, y, w, h, 12); ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('🔓 ESCAPE PLAN', x + 16, y + 32);
  ctx.fillStyle = '#9fc4c9';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(`locks open: ${locksOpenCount(state.locks)} / 3`, x + 16, y + 56);

  checklistItems(state).forEach((item, i) => {
    const rowY = y + 88 + i * 29;
    ctx.beginPath();
    ctx.arc(x + 26, rowY - 6, 10, 0, Math.PI * 2);
    ctx.fillStyle = item.done ? '#2e9e6b' : '#16303a';
    ctx.fill();
    ctx.strokeStyle = item.done ? '#7be0ae' : '#c9973f';
    ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(item.done ? '✓' : String(i + 1), x + 26, rowY - 1);
    ctx.textAlign = 'left';
    ctx.fillStyle = item.done ? '#8fd8b2' : '#f4e9c8';
    ctx.font = `${item.done ? '' : 'bold '}17px Georgia, serif`;
    ctx.fillText(item.label, x + 46, rowY);
    if (item.done) {
      ctx.strokeStyle = 'rgba(143,216,178,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 46, rowY - 6);
      ctx.lineTo(x + 46 + ctx.measureText(item.label).width, rowY - 6);
      ctx.stroke();
    }
  });
}

export function drawMessageStrip(ctx, state) {
  const age = state.elapsed - state.messageAt;
  const alpha = state.phase !== 'playing' ? 1 : Math.max(0.35, Math.min(1, 1.6 - age * 0.12));
  ctx.save();
  ctx.globalAlpha = alpha;
  const text = state.message;
  ctx.font = 'bold 19px Georgia, serif';
  const w = Math.min(1120, ctx.measureText(text).width + 56);
  const x = (1280 - w) / 2; const y = 596;
  roundedRect(ctx, x, y, w, 38, 19);
  ctx.fillStyle = 'rgba(6,18,23,0.9)';
  ctx.fill();
  ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.textAlign = 'center';
  ctx.fillText(text, 640, y + 26);
  ctx.restore();
}

export function drawEndPanel(ctx, state) {
  const escaped = state.phase === 'escaped';
  ctx.fillStyle = escaped ? 'rgba(4,20,24,0.45)' : 'rgba(3,12,20,0.72)';
  ctx.fillRect(0, 54, 1280, 588);
  const x = 340; const y = 150; const w = 600; const h = 380;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 30;
  roundedRect(ctx, x, y, w, h, 20);
  ctx.fillStyle = escaped ? '#0d2b30' : '#0a1a26';
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = escaped ? '#ffd166' : '#3a6a7a'; ctx.lineWidth = 3.5;
  roundedRect(ctx, x, y, w, h, 20); ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = escaped ? '#ffd166' : '#9fc4c9';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText(escaped ? '🌅 YOU ESCAPED!' : '🌊 THE TIDE TOOK YOU', 640, y + 84);
  ctx.fillStyle = '#f4e9c8';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText(
    escaped ? 'Salt air, gulls, and a lighthouse saved before the bell.' : 'The bell tolls over a drowned study. Try again, keeper.',
    640, y + 122,
  );

  const rows = [
    ['Time to spare', formatClock(state.timeLeft)],
    ['Clicks', String(state.clicks)],
    ['Hints used', String(state.hintsUsed)],
    ['Locks opened', `${locksOpenCount(state.locks)} / 3`],
  ];
  rows.forEach(([label, value], i) => {
    const rowY = y + 176 + i * 42;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9fc4c9'; ctx.font = '20px Georgia, serif';
    ctx.fillText(label, x + 90, rowY);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText(value, x + w - 90, rowY);
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(escaped ? `SCORE ${finalScore(state)}` : 'SCORE —', 640, y + 356);
  ctx.fillStyle = '#9fc4c9';
  ctx.font = '16px Georgia, serif';
  ctx.fillText('press R or click Restart to play again', 640, y + h + 34);
}

export function drawPauseVeil(ctx) {
  ctx.fillStyle = 'rgba(4,16,21,0.66)';
  ctx.fillRect(0, 54, 1280, 588);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('⏸ PAUSED', 640, 350);
  ctx.fillStyle = '#f4e9c8';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('the tide waits for no one — except now. click Pause to resume', 640, 392);
}
