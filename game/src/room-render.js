// room-render.js — draws the drowned lighthouse study, one room, one frame.
// Deep teal stone, brass and amber lamplight: unease you can still read.
// Every lock, clue and hiding place is painted large enough to survive
// being shrunk, because the room itself is the game's first impression.
import { ROOM, HOTSPOTS, hotspotCenter } from './input-hotspots.js';
import { SYMBOL_GLYPHS, TIDE_SECONDS } from './puzzles-chain.js';
import { mulberry32 } from './puzzles-chain.js';

const BRASS = '#c9973f';
const BRASS_LIGHT = '#ffd166';
const CREAM = '#f4e9c8';

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function plaque(ctx, cx, y, text, good) {
  ctx.font = 'bold 16px Georgia, serif';
  const w = ctx.measureText(text).width + 24;
  roundedRect(ctx, cx - w / 2, y, w, 27, 7);
  ctx.fillStyle = good ? '#14532d' : '#3a2410';
  ctx.fill();
  ctx.strokeStyle = good ? '#7be0ae' : BRASS_LIGHT;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = good ? '#b7f4cf' : '#ffe9b0';
  ctx.textAlign = 'center';
  ctx.fillText(text, cx, y + 19);
}

function drawWallsAndFloor(ctx, state, time) {
  const wall = ctx.createLinearGradient(0, 54, 0, 560);
  wall.addColorStop(0, '#173d45');
  wall.addColorStop(0.7, '#102e36');
  wall.addColorStop(1, '#0b2229');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 54, 1280, 506);

  // Stone courses with damp stains creeping from the corners.
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 2;
  for (let y = 96; y < 560; y += 46) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y); ctx.stroke();
    for (let x = ((y / 46) % 2) * 60; x < 1280; x += 120) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 46); ctx.stroke();
    }
  }
  const damp = ctx.createRadialGradient(60, 560, 40, 60, 560, 520);
  damp.addColorStop(0, 'rgba(10,60,66,0.55)');
  damp.addColorStop(1, 'rgba(10,60,66,0)');
  ctx.fillStyle = damp;
  ctx.fillRect(0, 54, 1280, 506);

  // Wooden floor in shallow perspective.
  const floor = ctx.createLinearGradient(0, 560, 0, 642);
  floor.addColorStop(0, '#4a3220');
  floor.addColorStop(1, '#2c1c10');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 560, 1280, 82);
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  for (let i = 0; i <= 12; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 116 - 40, 642);
    ctx.lineTo(640 + (i * 116 - 640) * 0.82, 560);
    ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, 560); ctx.lineTo(1280, 560); ctx.stroke();

  // Seeping water: the puddle grows as the tide bell approaches.
  const risen = 1 - state.timeLeft / TIDE_SECONDS;
  ctx.fillStyle = 'rgba(29,138,153,0.35)';
  ctx.beginPath();
  ctx.ellipse(180, 632, 120 + risen * 260, 12 + risen * 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(159,196,201,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(180, 632, (120 + risen * 260) * (0.55 + 0.1 * Math.sin(time * 2)), 7, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawPorthole(ctx, state, time) {
  const { x, y, r } = ROOM.porthole;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  const sea = ctx.createLinearGradient(0, y - r, 0, y + r);
  sea.addColorStop(0, '#0d2f4a');
  sea.addColorStop(0.55, '#14506b');
  sea.addColorStop(1, '#0a3d4d');
  ctx.fillStyle = sea;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  // Moon and its drowned reflection.
  ctx.fillStyle = '#f7ead0';
  ctx.beginPath(); ctx.arc(x + 42, y - 52, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0d2f4a';
  ctx.beginPath(); ctx.arc(x + 50, y - 58, 14, 0, Math.PI * 2); ctx.fill();
  // Rising water line inside the glass.
  const risen = 1 - state.timeLeft / TIDE_SECONDS;
  const waterY = y + r - 26 - risen * (r * 1.25);
  ctx.fillStyle = 'rgba(29,160,175,0.72)';
  ctx.beginPath();
  ctx.moveTo(x - r, y + r);
  for (let px = x - r; px <= x + r; px += 8) {
    ctx.lineTo(px, waterY + Math.sin(px * 0.09 + time * 2.4) * 5);
  }
  ctx.lineTo(x + r, y + r);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(220,245,248,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let px = x - r; px <= x + r; px += 8) {
    const py = waterY + Math.sin(px * 0.09 + time * 2.4) * 5;
    if (px === x - r) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  // Bubbles pressed against the glass.
  ctx.fillStyle = 'rgba(220,245,248,0.5)';
  const rand = mulberry32(41);
  for (let i = 0; i < 16; i += 1) {
    const bx = x - r + rand() * r * 2;
    const by = y + r - ((rand() * 140 + time * 14) % 150);
    ctx.beginPath(); ctx.arc(bx, by, 2 + rand() * 3.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Brass ring and rivets.
  ctx.lineWidth = 15;
  ctx.strokeStyle = BRASS;
  ctx.beginPath(); ctx.arc(x, y, r + 6, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#7a5518';
  ctx.beginPath(); ctx.arc(x, y, r + 13, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#7a5518';
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * (r + 6), y + Math.sin(a) * (r + 6), 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTideClock(ctx, state) {
  const { x, y, r } = ROOM.clock;
  ctx.fillStyle = '#5a3d1c';
  ctx.beginPath(); ctx.arc(x, y, r + 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#efe3c2';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#33424a';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ['XII', 'III', 'VI', 'IX'].forEach((label, i) => {
    const a = (i / 4) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(label, x + Math.cos(a) * (r - 13), y + Math.sin(a) * (r - 13) + 5);
  });
  const frac = 1 - state.timeLeft / TIDE_SECONDS;
  const minuteAngle = -Math.PI / 2 + frac * Math.PI * 2;
  const hourAngle = -Math.PI / 2 + (0.72 + frac * 0.28) * Math.PI * 2;
  ctx.strokeStyle = '#26333a'; ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(hourAngle) * 22, y + Math.sin(hourAngle) * 22); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(minuteAngle) * 34, y + Math.sin(minuteAngle) * 34); ctx.stroke();
  ctx.fillStyle = BRASS;
  ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a2e35';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText('TIDE', x, y + 24);
}

function drawTidePainting(ctx, state, time) {
  const p = ROOM.painting;
  ctx.fillStyle = '#6b4a1e';
  roundedRect(ctx, p.x - 10, p.y - 10, p.w + 20, p.h + 20, 8); ctx.fill();
  ctx.strokeStyle = BRASS_LIGHT; ctx.lineWidth = 3;
  roundedRect(ctx, p.x - 10, p.y - 10, p.w + 20, p.h + 20, 8); ctx.stroke();

  const sky = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
  sky.addColorStop(0, '#12283f');
  sky.addColorStop(0.45, '#1d5a6b');
  sky.addColorStop(1, '#0e4250');
  ctx.fillStyle = sky;
  ctx.fillRect(p.x, p.y, p.w, p.h);

  // Stars and the lighthouse on its rock.
  const rand = mulberry32(97);
  ctx.fillStyle = 'rgba(255,244,200,0.9)';
  for (let i = 0; i < 26; i += 1) {
    ctx.beginPath();
    ctx.arc(p.x + rand() * p.w, p.y + rand() * 62, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  const lx = p.x + 168; const ly = p.y + 26;
  const beam = ctx.createLinearGradient(lx, ly, p.x + 20, ly + 46);
  beam.addColorStop(0, 'rgba(255,225,150,0.75)');
  beam.addColorStop(1, 'rgba(255,225,150,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(lx, ly); ctx.lineTo(p.x + 14, ly + 26); ctx.lineTo(p.x + 14, ly + 66);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8e0cc';
  ctx.beginPath();
  ctx.moveTo(lx - 11, ly + 74); ctx.lineTo(lx - 7, ly + 8); ctx.lineTo(lx + 7, ly + 8); ctx.lineTo(lx + 11, ly + 74);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a33b2e';
  ctx.fillRect(lx - 9, ly + 30, 18, 13);
  ctx.fillRect(lx - 10, ly + 56, 20, 13);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(lx, ly + 2, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#26333a';
  ctx.beginPath();
  ctx.moveTo(lx - 26, ly + 92); ctx.lineTo(lx + 26, ly + 92); ctx.lineTo(lx + 12, ly + 72); ctx.lineTo(lx - 12, ly + 72);
  ctx.closePath(); ctx.fill();

  // Painted waves — and hidden in plain sight, the four bell hours.
  for (let row = 0; row < 3; row += 1) {
    const baseY = p.y + 118 + row * 27;
    ctx.strokeStyle = row === 1 ? 'rgba(190,235,240,0.95)' : 'rgba(120,200,212,0.65)';
    ctx.lineWidth = row === 1 ? 4 : 3;
    ctx.beginPath();
    for (let px = p.x + 6; px <= p.x + p.w - 6; px += 6) {
      const py = baseY + Math.sin(px * 0.11 + row * 1.7 + time * 0.7) * 6;
      if (px === p.x + 6) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  state.code.split('').forEach((digit, i) => {
    const dx = p.x + 34 + i * 48;
    const dy = p.y + 152 + Math.sin(i * 1.9) * 8;
    ctx.fillStyle = 'rgba(6,24,30,0.72)';
    ctx.beginPath(); ctx.arc(dx, dy - 13, 19, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = BRASS_LIGHT; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText(digit, dx, dy);
  });
  plaque(ctx, p.x + p.w / 2 - 14, p.y + p.h + 16, '“THE FOUR BELLS” · clue', state.foundChart);
}

function drawBookshelf(ctx, state) {
  const b = ROOM.bookshelf;
  ctx.fillStyle = '#3d2812';
  roundedRect(ctx, b.x - 8, b.y - 8, b.w + 16, b.h + 16, 8); ctx.fill();
  ctx.fillStyle = '#241708';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  const rand = mulberry32(1234);
  const palette = ['#7a2e35', '#1d6f7a', '#b8862e', '#3f5a36', '#54406e', '#8a4a2a', '#28536b'];
  for (let shelf = 0; shelf < 4; shelf += 1) {
    const shelfY = b.y + 14 + shelf * 88;
    let bx = b.x + 8;
    while (bx < b.x + b.w - 16) {
      const bw = 11 + rand() * 8;
      const bh = 52 + rand() * 14;
      ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
      ctx.fillRect(bx, shelfY + 68 - bh, bw, bh);
      ctx.fillStyle = 'rgba(255,233,176,0.75)';
      ctx.fillRect(bx + 2, shelfY + 68 - bh + 7, bw - 4, 3);
      bx += bw + 2.5;
    }
    ctx.fillStyle = '#5a3d1c';
    ctx.fillRect(b.x + 2, shelfY + 68, b.w - 4, 9);
  }
  // The three bookmarked volumes stand proud on the second shelf,
  // their spine symbols spelling the dial order left to right.
  const bookColors = ['#8a2432', '#14666e', '#a87a1e'];
  state.dialOrder.forEach((symbol, i) => {
    const bx = b.x + 14 + i * 38;
    const by = b.y + 104;
    ctx.save();
    ctx.shadowColor = 'rgba(255,209,102,0.65)';
    ctx.shadowBlur = state.foundBooks ? 16 : 7;
    ctx.fillStyle = bookColors[i];
    roundedRect(ctx, bx, by, 32, 72, 4); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = BRASS_LIGHT; ctx.lineWidth = 2.2;
    roundedRect(ctx, bx, by, 32, 72, 4); ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = symbol === 'fish' ? 'bold 17px Georgia, serif' : 'bold 27px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(SYMBOL_GLYPHS[symbol], bx + 16, by + 42);
    ctx.fillStyle = '#f4e9c8';
    ctx.beginPath();
    ctx.moveTo(bx + 10, by); ctx.lineTo(bx + 22, by); ctx.lineTo(bx + 22, by + 18); ctx.lineTo(bx + 16, by + 12); ctx.lineTo(bx + 10, by + 18);
    ctx.closePath(); ctx.fill();
  });
  plaque(ctx, b.x + b.w / 2, b.y + b.h - 34, '3 bookmarked books', state.foundBooks);
}

function drawDeskAndLamp(ctx, state, time) {
  const d = ROOM.desk;
  // Lamp glow first, so the desk sits inside its own light.
  const flicker = 0.92 + 0.08 * Math.sin(time * 11) * Math.sin(time * 5.3);
  const glow = ctx.createRadialGradient(540, 410, 12, 540, 410, 250 * flicker);
  glow.addColorStop(0, 'rgba(255,190,90,0.42)');
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(280, 130, 540, 480);

  ctx.fillStyle = '#4a3018';
  ctx.fillRect(d.x + 14, d.y + 66, 20, 84);
  ctx.fillRect(d.x + d.w - 34, d.y + 66, 20, 84);
  const top = ctx.createLinearGradient(0, d.y, 0, d.y + 70);
  top.addColorStop(0, '#7a5228');
  top.addColorStop(1, '#553816');
  ctx.fillStyle = top;
  roundedRect(ctx, d.x, d.y + 40, d.w, 34, 6); ctx.fill();
  ctx.strokeStyle = '#2c1c0c'; ctx.lineWidth = 2.4; ctx.stroke();
  // Drawer with a brass pull.
  ctx.fillStyle = '#65421e';
  roundedRect(ctx, d.x + 74, d.y + 82, 120, 40, 5); ctx.fill();
  ctx.strokeStyle = BRASS; ctx.stroke();
  ctx.fillStyle = BRASS_LIGHT;
  ctx.beginPath(); ctx.arc(d.x + 134, d.y + 102, 7, 0, Math.PI * 2); ctx.fill();

  // Scattered charts and the keeper's note.
  ctx.save();
  ctx.translate(d.x + 62, d.y + 42);
  ctx.rotate(-0.09);
  ctx.fillStyle = '#e8dcc0'; ctx.fillRect(-46, -26, 92, 52);
  ctx.strokeStyle = '#1d6f7a'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let px = -40; px <= 40; px += 5) ctx.lineTo(px, Math.sin(px * 0.22) * 8 + 4);
  ctx.stroke();
  ctx.fillStyle = '#8a5a1e'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('tide chart', 0, -12);
  ctx.restore();
  ctx.save();
  ctx.translate(d.x + 150, d.y + 46);
  ctx.rotate(0.14);
  ctx.fillStyle = '#f0e6cc'; ctx.fillRect(-30, -20, 60, 40);
  ctx.strokeStyle = '#7a6a4a'; ctx.lineWidth = 2;
  [-9, -2, 5].forEach((yy) => { ctx.beginPath(); ctx.moveTo(-22, yy); ctx.lineTo(22, yy); ctx.stroke(); });
  ctx.fillStyle = '#a33b2e';
  ctx.beginPath(); ctx.arc(18, 12, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // The oil lamp itself, flame trembling.
  const lampX = 540; const lampY = 448;
  ctx.fillStyle = BRASS;
  ctx.beginPath();
  ctx.moveTo(lampX - 22, lampY);
  ctx.lineTo(lampX - 12, lampY - 26);
  ctx.lineTo(lampX + 12, lampY - 26);
  ctx.lineTo(lampX + 22, lampY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,214,140,0.9)';
  roundedRect(ctx, lampX - 13, lampY - 58, 26, 34, 10); ctx.fill();
  const flameH = 20 + Math.sin(time * 13) * 3.4;
  const flame = ctx.createRadialGradient(lampX, lampY - 40, 2, lampX, lampY - 40, 20);
  flame.addColorStop(0, '#fff6d8');
  flame.addColorStop(0.5, '#ffb84d');
  flame.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.ellipse(lampX, lampY - 40, 8, flameH / 1.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a5518'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(lampX, lampY - 66, 10, Math.PI, 0); ctx.stroke();
}

function drawRugAndChest(ctx, state, time) {
  const rug = ROOM.rug;
  ctx.fillStyle = '#8a3646';
  ctx.beginPath();
  ctx.ellipse(rug.x + rug.w / 2, rug.y + 34, rug.w / 2, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(rug.x + rug.w / 2, rug.y + 34, rug.w / 2 - 14, 25, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(244,233,200,0.55)'; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i += 1) {
    const cx = rug.x + 52 + i * 42;
    ctx.beginPath();
    ctx.moveTo(cx, rug.y + 18); ctx.lineTo(cx + 13, rug.y + 34); ctx.lineTo(cx, rug.y + 50); ctx.lineTo(cx - 13, rug.y + 34);
    ctx.closePath(); ctx.stroke();
  }
  // The rug's curled corner — and, until found, a glint beneath it.
  ctx.fillStyle = '#94404f';
  ctx.beginPath();
  ctx.moveTo(rug.x + 6, rug.y + 40);
  ctx.quadraticCurveTo(rug.x + 58, rug.y + 6, rug.x + 96, rug.y + 34);
  ctx.quadraticCurveTo(rug.x + 52, rug.y + 44, rug.x + 6, rug.y + 40);
  ctx.fill();
  if (!state.foundKey) {
    const sparkle = 0.55 + 0.45 * Math.sin(time * 4);
    ctx.save();
    ctx.globalAlpha = sparkle;
    ctx.strokeStyle = '#ffe9b0'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    const sx = rug.x + 66; const sy = rug.y + 34;
    [[0, -13, 0, 13], [-13, 0, 13, 0], [-9, -9, 9, 9], [9, -9, -9, 9]].forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath(); ctx.moveTo(sx + x1, sy + y1); ctx.lineTo(sx + x2, sy + y2); ctx.stroke();
    });
    ctx.restore();
  }

  const c = ROOM.chest;
  ctx.fillStyle = '#4a3018';
  roundedRect(ctx, c.x, c.y + 22, c.w, c.h - 22, 8); ctx.fill();
  ctx.fillStyle = '#65421e';
  ctx.beginPath();
  ctx.ellipse(c.x + c.w / 2, c.y + 24, c.w / 2, 26, 0, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#2c1c0c'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(c.x + c.w / 2, c.y + 24, c.w / 2, 26, 0, Math.PI, 0);
  ctx.stroke();
  [c.x + 22, c.x + c.w - 34].forEach((bandX) => {
    ctx.fillStyle = '#33424a';
    ctx.fillRect(bandX, c.y + 4, 12, c.h - 6);
  });
  ctx.fillStyle = BRASS;
  roundedRect(ctx, c.x + c.w / 2 - 13, c.y + 26, 26, 30, 5); ctx.fill();
  ctx.fillStyle = '#3a2a10';
  ctx.beginPath(); ctx.arc(c.x + c.w / 2, c.y + 38, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(c.x + c.w / 2 - 2.5, c.y + 38, 5, 10);
}

function drawBarrelAndRope(ctx) {
  // A rain barrel and coiled rope fill the study's drowned corner.
  const bx = 96; const by = 452;
  const barrel = ctx.createLinearGradient(bx, 0, bx + 104, 0);
  barrel.addColorStop(0, '#4a3018');
  barrel.addColorStop(0.5, '#7a5228');
  barrel.addColorStop(1, '#3d2812');
  ctx.fillStyle = barrel;
  ctx.beginPath();
  ctx.moveTo(bx + 8, by);
  ctx.quadraticCurveTo(bx - 6, by + 62, bx + 10, by + 118);
  ctx.lineTo(bx + 94, by + 118);
  ctx.quadraticCurveTo(bx + 110, by + 62, bx + 96, by);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2.4;
  [26, 52, 78].forEach((off) => {
    ctx.beginPath(); ctx.moveTo(bx + off, by + 2); ctx.lineTo(bx + off, by + 116); ctx.stroke();
  });
  ctx.strokeStyle = '#33424a'; ctx.lineWidth = 7;
  [by + 16, by + 98].forEach((bandY) => {
    ctx.beginPath();
    ctx.moveTo(bx + 2, bandY);
    ctx.quadraticCurveTo(bx + 52, bandY + 9, bx + 102, bandY);
    ctx.stroke();
  });
  ctx.fillStyle = '#1d8a99';
  ctx.beginPath(); ctx.ellipse(bx + 52, by + 3, 44, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(220,245,248,0.7)'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.ellipse(bx + 52, by + 3, 28, 6, 0, 0, Math.PI * 2); ctx.stroke();
  // Coiled rope beside it.
  ctx.strokeStyle = '#b89a62'; ctx.lineWidth = 6;
  [30, 21, 12].forEach((r) => {
    ctx.beginPath(); ctx.ellipse(248, 596, r + 14, r * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
  });
}

function drawChainAndPadlock(ctx, state) {
  const door = ROOM.door;
  if (!state.locks.chain) {
    // Heavy chain slung diagonally across the steel door.
    ctx.lineCap = 'round';
    for (let pass = 0; pass < 2; pass += 1) {
      const yOff = pass * 30;
      ctx.strokeStyle = pass ? '#2c383e' : '#46565e';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(door.x + 6, 196 + yOff);
      ctx.quadraticCurveTo(door.x + 130, 268 + yOff, door.x + door.w - 6, 196 + yOff);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(200,220,225,0.5)';
      ctx.lineWidth = 2.4;
      for (let i = 0; i <= 12; i += 1) {
        const t = i / 12;
        const px = door.x + 6 + t * (door.w - 12);
        const py = (1 - t) * (1 - t) * (196 + yOff) + 2 * (1 - t) * t * (268 + yOff) + t * t * (196 + yOff);
        ctx.beginPath();
        ctx.ellipse(px, py, 9, 5.5, (t - 0.5) * 1.1, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  } else {
    // Fallen chain pooled at the door's foot.
    ctx.strokeStyle = '#46565e';
    ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(door.x + 26, 606);
    ctx.quadraticCurveTo(door.x + 110, 578, door.x + 190, 608);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(200,220,225,0.5)';
    ctx.lineWidth = 2.2;
    for (let i = 0; i <= 8; i += 1) {
      ctx.beginPath();
      ctx.ellipse(door.x + 34 + i * 20, 602 - Math.sin(i * 0.8) * 9, 9, 5.5, 0.3, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // The brass padlock, shut or sprung.
  const p = ROOM.padlock;
  const cx = p.x + p.w / 2;
  ctx.strokeStyle = '#8a8f96';
  ctx.lineWidth = 11;
  ctx.beginPath();
  if (state.locks.chain) ctx.arc(cx + 16, p.y + 34, 27, Math.PI * 0.95, Math.PI * 2.25);
  else ctx.arc(cx, p.y + 36, 27, Math.PI, 0);
  ctx.stroke();
  const body = ctx.createLinearGradient(p.x, p.y + 30, p.x, p.y + p.h);
  body.addColorStop(0, '#e8b64c');
  body.addColorStop(1, '#9a6d1e');
  ctx.fillStyle = body;
  roundedRect(ctx, p.x + 8, p.y + 32, p.w - 16, p.h - 36, 12); ctx.fill();
  ctx.strokeStyle = '#6b4a10'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#3a2a10';
  ctx.beginPath(); ctx.arc(cx, p.y + 62, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(cx - 4.5, p.y + 62, 9, 22);
  if (state.locks.chain) {
    ctx.fillStyle = '#14532d';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('✓', cx + 26, p.y + 58);
  }
}

function drawDoorKeypadPanel(ctx, state) {
  const k = ROOM.keypadPanel;
  ctx.fillStyle = '#1c2b32';
  roundedRect(ctx, k.x, k.y, k.w, k.h, 10); ctx.fill();
  ctx.strokeStyle = state.locks.keypad ? '#7be0ae' : BRASS;
  ctx.lineWidth = 3; ctx.stroke();
  // Screen: the entered bell hours, or the verdict.
  ctx.fillStyle = state.locks.keypad ? '#14532d' : '#0a2e2a';
  roundedRect(ctx, k.x + 8, k.y + 9, k.w - 16, 30, 5); ctx.fill();
  ctx.fillStyle = state.locks.keypad ? '#b7f4cf' : '#7be0d4';
  ctx.font = 'bold 19px monospace';
  ctx.textAlign = 'center';
  const shown = state.locks.keypad ? 'OPEN' : (state.keypadEntry.padEnd(4, '·'));
  ctx.fillText(shown, k.x + k.w / 2, k.y + 31);
  // Twelve little keys.
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      const kx = k.x + 10 + col * 19;
      const ky = k.y + 48 + row * 17;
      ctx.fillStyle = '#33424a';
      roundedRect(ctx, kx, ky, 15, 13, 3); ctx.fill();
      ctx.fillStyle = CREAM;
      ctx.font = 'bold 10px Georgia, serif';
      const label = row < 3 ? String(row * 3 + col + 1) : ['*', '0', '#'][col];
      ctx.fillText(label, kx + 7.5, ky + 10.5);
    }
  }
}

function drawDoorDialPanel(ctx, state) {
  const d = ROOM.dialPanel;
  ctx.fillStyle = '#1c2b32';
  roundedRect(ctx, d.x, d.y, d.w, d.h, 12); ctx.fill();
  ctx.strokeStyle = state.locks.dial ? '#7be0ae' : BRASS;
  ctx.lineWidth = 3; ctx.stroke();
  // Three symbol windows showing the rings as they stand.
  state.dialRings.forEach((symbol, i) => {
    const cx = d.x + 24 + i * 37;
    const cy = d.y + 42;
    ctx.fillStyle = '#0a2229';
    ctx.beginPath(); ctx.arc(cx, cy, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = BRASS; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = symbol === 'fish' ? 'bold 13px Georgia, serif' : 'bold 21px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(SYMBOL_GLYPHS[symbol], cx, cy + 7);
    ctx.fillStyle = '#9fc4c9';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.fillText(String(i + 1), cx, cy + 34);
  });
  ctx.fillStyle = state.locks.dial ? '#7be0ae' : '#9fc4c9';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.locks.dial ? 'BOLTS SLID ✓' : 'turn the rings', d.x + d.w / 2, d.y + d.h - 14);
}

function drawSteelDoor(ctx, state, time) {
  const door = ROOM.door;
  const open = state.doorOpenAmount;

  // Bright doorway behind the swinging steel.
  if (open > 0.02) {
    const dawn = ctx.createLinearGradient(door.x, 0, door.x + door.w, 0);
    dawn.addColorStop(0, '#ffe9b0');
    dawn.addColorStop(0.6, '#ffb84d');
    dawn.addColorStop(1, '#7fd4e0');
    ctx.fillStyle = dawn;
    ctx.fillRect(door.x, door.y, door.w, door.h);
    ctx.fillStyle = 'rgba(255,246,216,0.95)';
    ctx.beginPath(); ctx.arc(door.x + door.w - 62, door.y + 108, 34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,60,70,0.85)';
    ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    [[70, 150], [118, 118], [160, 168]].forEach(([gx, gy]) => {
      const flap = Math.sin(time * 6 + gx) * 4;
      ctx.beginPath();
      ctx.moveTo(door.x + gx - 15, door.y + gy + flap);
      ctx.quadraticCurveTo(door.x + gx, door.y + gy - 8, door.x + gx + 2, door.y + gy);
      ctx.quadraticCurveTo(door.x + gx + 6, door.y + gy - 8, door.x + gx + 19, door.y + gy + flap);
      ctx.stroke();
    });
    ctx.fillStyle = 'rgba(20,60,70,0.8)';
    ctx.beginPath();
    ctx.moveTo(door.x + 34, door.y + 330); ctx.lineTo(door.x + 44, door.y + 210);
    ctx.lineTo(door.x + 62, door.y + 210); ctx.lineTo(door.x + 72, door.y + 330);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(door.x + 40, door.y + 196, 26, 16);
    ctx.strokeStyle = 'rgba(20,80,90,0.8)';
    ctx.lineWidth = 3;
    for (let row = 0; row < 4; row += 1) {
      ctx.beginPath();
      for (let px = door.x + 8; px <= door.x + door.w - 8; px += 8) {
        const py = door.y + door.h - 60 - row * 26 + Math.sin(px * 0.08 + time * 2 + row) * 4;
        if (px === door.x + 8) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  }

  ctx.save();
  // The door swings on its left hinge: squash toward the hinge as it opens.
  ctx.translate(door.x, 0);
  ctx.scale(1 - open * 0.86, 1);
  ctx.translate(-door.x, 0);
  const steel = ctx.createLinearGradient(door.x, 0, door.x + door.w, 0);
  steel.addColorStop(0, '#2e4a52');
  steel.addColorStop(0.5, '#3d5f68');
  steel.addColorStop(1, '#243e46');
  ctx.fillStyle = steel;
  roundedRect(ctx, door.x, door.y, door.w, door.h, 16); ctx.fill();
  ctx.strokeStyle = '#101e24'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = 'rgba(201,151,63,0.55)'; ctx.lineWidth = 2.4;
  roundedRect(ctx, door.x + 16, door.y + 16, door.w - 32, door.h - 32, 12); ctx.stroke();
  // Rivets down both edges.
  ctx.fillStyle = '#16262c';
  for (let i = 0; i < 9; i += 1) {
    const ry = door.y + 34 + i * 60;
    [door.x + 16, door.x + door.w - 16].forEach((rx) => {
      ctx.beginPath(); ctx.arc(rx, ry, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(220,240,245,0.5)';
      ctx.beginPath(); ctx.arc(rx - 2, ry - 2, 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#16262c';
    });
  }
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚓ VAULT DOOR', door.x + door.w / 2, door.y + 46);
  ctx.fillStyle = '#9fc4c9';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('three locks, one way out', door.x + door.w / 2, door.y + 70);

  drawChainAndPadlock(ctx, state);
  drawDoorKeypadPanel(ctx, state);
  drawDoorDialPanel(ctx, state);

  // The great wheel.
  const wheel = ROOM.wheel;
  const spin = open * Math.PI * 2.2 + (state.locks.chain && state.locks.keypad && state.locks.dial ? Math.sin(time * 2) * 0.05 : 0);
  ctx.save();
  ctx.translate(wheel.x, wheel.y);
  ctx.rotate(spin);
  ctx.strokeStyle = BRASS; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.arc(0, 0, wheel.r - 6, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 7;
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
    ctx.lineTo(Math.cos(a) * (wheel.r + 4), Math.sin(a) * (wheel.r + 4));
    ctx.stroke();
    ctx.fillStyle = BRASS_LIGHT;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * (wheel.r + 6), Math.sin(a) * (wheel.r + 6), 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#7a5518';
  ctx.beginPath(); ctx.arc(wheel.x, wheel.y, 13, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Lock plaques stay put even while the door swings.
  plaque(ctx, 1048, 348, state.locks.chain ? '1 CHAIN ✓' : '1 CHAIN 🔒', state.locks.chain);
  plaque(ctx, 1186, 348, state.locks.keypad ? '2 KEYPAD ✓' : '2 KEYPAD 🔒', state.locks.keypad);
  plaque(ctx, 1048, 520, state.locks.dial ? '3 DIAL ✓' : '3 DIAL 🔒', state.locks.dial);
  plaque(ctx, 1186, 520, open > 0.5 ? 'ESCAPED!' : 'THE WHEEL', open > 0.5);
}

function drawHoverHighlight(ctx, hoverSpot) {
  if (!hoverSpot) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,209,102,0.95)';
  ctx.lineWidth = 3.4;
  ctx.setLineDash([9, 6]);
  if (hoverSpot.rect) {
    const r = hoverSpot.rect;
    roundedRect(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, 12);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(hoverSpot.circle.x, hoverSpot.circle.y, hoverSpot.circle.r + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  const center = hotspotCenter(hoverSpot);
  ctx.font = 'bold 17px Georgia, serif';
  const w = ctx.measureText(hoverSpot.label).width + 26;
  const labelY = Math.max(64, (hoverSpot.rect ? hoverSpot.rect.y : hoverSpot.circle.y - hoverSpot.circle.r) - 40);
  const labelX = Math.min(1272 - w, Math.max(8, center.x - w / 2));
  roundedRect(ctx, labelX, labelY, w, 30, 15);
  ctx.fillStyle = 'rgba(6,18,23,0.94)';
  ctx.fill();
  ctx.strokeStyle = BRASS_LIGHT; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.textAlign = 'center';
  ctx.fillText(hoverSpot.label, labelX + w / 2, labelY + 21);
  ctx.restore();
}


function drawCeilingDripsAndMotes(ctx, time) {
  // Water finds its way in: slow drips from the ceiling seams.
  ctx.strokeStyle = 'rgba(159,214,222,0.75)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  [210, 470, 760, 1010].forEach((dx, i) => {
    const cycle = (time * 0.22 + i * 0.27) % 1;
    const dy = 58 + cycle * cycle * 470;
    ctx.globalAlpha = cycle < 0.12 ? cycle / 0.12 : 1 - Math.max(0, cycle - 0.85) / 0.15;
    ctx.beginPath();
    ctx.moveTo(dx, dy - 13);
    ctx.lineTo(dx, dy);
    ctx.stroke();
    if (cycle > 0.92) {
      ctx.beginPath();
      ctx.ellipse(dx, 556, 16 * (cycle - 0.92) * 12, 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
  ctx.globalAlpha = 1;
  // Dust motes drifting through the lamplight.
  ctx.fillStyle = 'rgba(255,225,160,0.5)';
  const rand = mulberry32(555);
  for (let i = 0; i < 22; i += 1) {
    const mx = 360 + rand() * 380 + Math.sin(time * 0.4 + i * 1.7) * 14;
    const my = 300 + rand() * 190 + Math.cos(time * 0.3 + i * 2.3) * 10;
    ctx.beginPath();
    ctx.arc(mx, my, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPickupSparkle(ctx, state) {
  const age = state.elapsed - state.sparkleAt;
  if (age < 0 || age > 0.8) return;
  ctx.save();
  ctx.globalAlpha = 1 - age / 0.8;
  ctx.strokeStyle = '#ffe9b0';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2 + age * 2;
    const inner = 12 + age * 46;
    const outer = inner + 16;
    ctx.beginPath();
    ctx.moveTo(state.sparkleX + Math.cos(angle) * inner, state.sparkleY + Math.sin(angle) * inner);
    ctx.lineTo(state.sparkleX + Math.cos(angle) * outer, state.sparkleY + Math.sin(angle) * outer);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawRoom(ctx, state, time, hoverSpotId) {
  const shakeAge = state.elapsed - state.shakeAt;
  ctx.save();
  if (shakeAge < 0.4) {
    ctx.translate(Math.sin(shakeAge * 60) * 6 * (1 - shakeAge / 0.4), 0);
  }
  drawWallsAndFloor(ctx, state, time);
  drawPorthole(ctx, state, time);
  drawTideClock(ctx, state);
  drawTidePainting(ctx, state, time);
  drawBookshelf(ctx, state);
  drawBarrelAndRope(ctx);
  drawRugAndChest(ctx, state, time);
  drawDeskAndLamp(ctx, state, time);
  drawSteelDoor(ctx, state, time);

  // Unlock flash: a ring of light where the last lock fell.
  const flashAge = state.elapsed - state.unlockFlashAt;
  if (flashAge < 0.9) {
    ctx.save();
    ctx.globalAlpha = 0.5 * (1 - flashAge / 0.9);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(1112, 330, 60 + flashAge * 260, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Vignette: the corners drown first.
  const vignette = ctx.createRadialGradient(640, 360, 380, 640, 360, 860);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(2,10,14,0.55)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 54, 1280, 588);

  drawCeilingDripsAndMotes(ctx, time);
  drawPickupSparkle(ctx, state);

  const hoverSpot = HOTSPOTS.find((spot) => spot.id === hoverSpotId) ?? null;
  if (state.phase === 'playing' && !state.overlay) drawHoverHighlight(ctx, hoverSpot);
  ctx.restore();
}
