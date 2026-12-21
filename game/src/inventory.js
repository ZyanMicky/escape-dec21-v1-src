// inventory.js — the bottom inventory bar: labelled slots for what you found.
// Click a slot to select the item, then click its target in the room.

export const INVENTORY_BAR = { x: 0, y: 642, w: 1280, h: 78 };
export const SLOT = { w: 168, h: 60, gap: 12, x: 196, y: 651 };

export function inventorySlotRect(index) {
  return { x: SLOT.x + index * (SLOT.w + SLOT.gap), y: SLOT.y, w: SLOT.w, h: SLOT.h };
}

export function inventorySlotAt(state, px, py) {
  for (let i = 0; i < state.inventory.length; i += 1) {
    const r = inventorySlotRect(i);
    if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return state.inventory[i];
  }
  return null;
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

// Little drawn icons, one per findable thing.
export function drawItemIcon(ctx, id, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineWidth = 4;
  if (id === 'brass-key') {
    ctx.strokeStyle = '#e8b64c';
    ctx.beginPath(); ctx.arc(-14, 0, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(24, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(16, 10); ctx.moveTo(24, 0); ctx.lineTo(24, 13); ctx.stroke();
  } else if (id === 'tide-chart') {
    ctx.fillStyle = '#e8dcc0'; ctx.fillRect(-20, -15, 40, 30);
    ctx.strokeStyle = '#1d6f7a'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = -16; x <= 16; x += 4) ctx.lineTo(x, Math.sin(x * 0.5) * 5);
    ctx.stroke();
    ctx.fillStyle = '#8a5a1e'; ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('4 · bells', 0, 13);
  } else if (id === 'keepers-note') {
    ctx.fillStyle = '#f0e6cc'; ctx.fillRect(-17, -16, 34, 32);
    ctx.strokeStyle = '#7a6a4a'; ctx.lineWidth = 2;
    [-8, -1, 6].forEach((y) => { ctx.beginPath(); ctx.moveTo(-12, y); ctx.lineTo(12, y); ctx.stroke(); });
    ctx.fillStyle = '#a33b2e'; ctx.beginPath(); ctx.arc(9, 11, 5, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'bookmarks') {
    ['#7a2e35', '#1d6f7a', '#b8862e'].forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.fillRect(-18 + i * 13, -16, 10, 32);
      ctx.fillStyle = '#f4e9c8';
      ctx.beginPath();
      ctx.moveTo(-18 + i * 13, 16); ctx.lineTo(-13 + i * 13, 9); ctx.lineTo(-8 + i * 13, 16);
      ctx.closePath(); ctx.fill();
    });
  }
  ctx.restore();
}

export function drawInventoryBar(ctx, state, hoverItemId) {
  const bar = INVENTORY_BAR;
  const grad = ctx.createLinearGradient(0, bar.y, 0, bar.y + bar.h);
  grad.addColorStop(0, '#12262c');
  grad.addColorStop(1, '#08161b');
  ctx.fillStyle = grad;
  ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
  ctx.fillStyle = '#c9973f';
  ctx.fillRect(0, bar.y, 1280, 3);

  ctx.fillStyle = '#e8c877';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('INVENTORY', 22, bar.y + 34);
  ctx.fillStyle = '#9fc4c9';
  ctx.font = '14px Georgia, serif';
  ctx.fillText(state.selectedItem ? 'now click its target' : 'click an item to use it', 22, bar.y + 56);

  for (let i = 0; i < 5; i += 1) {
    const r = inventorySlotRect(i);
    const item = state.inventory[i];
    const selected = item && state.selectedItem === item.id;
    const hovered = item && hoverItemId === item.id;
    roundedRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fillStyle = selected ? '#3d2f12' : hovered ? '#1d3a42' : '#10242b';
    ctx.fill();
    ctx.lineWidth = selected ? 3.5 : 2;
    ctx.strokeStyle = selected ? '#ffd166' : item ? '#c9973f' : '#2c4a52';
    ctx.stroke();
    if (item) {
      drawItemIcon(ctx, item.id, r.x + 38, r.y + 30);
      ctx.fillStyle = '#f4e9c8';
      ctx.font = 'bold 15px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText(item.label, r.x + 68, r.y + 36);
    } else {
      ctx.fillStyle = '#4a6a72';
      ctx.font = 'italic 14px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('empty', r.x + r.w / 2, r.y + 36);
    }
  }
}
