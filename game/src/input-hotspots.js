// input-hotspots.js — every clickable thing in the study, one table.
// Geometry lives here so rendering, hover labels and clicks never disagree.

export const ROOM = {
  porthole: { x: 402, y: 196, r: 92 },
  clock: { x: 540, y: 140, r: 44 },
  painting: { x: 596, y: 108, w: 208, h: 196 },
  bookshelf: { x: 826, y: 118, w: 128, h: 356 },
  desk: { x: 300, y: 408, w: 268, h: 150 },
  chest: { x: 692, y: 486, w: 158, h: 88 },
  rug: { x: 452, y: 550, w: 430, h: 64 },
  door: { x: 978, y: 84, w: 268, h: 536 },
  padlock: { x: 1046, y: 238, w: 92, h: 104 },
  keypadPanel: { x: 1158, y: 222, w: 72, h: 118 },
  dialPanel: { x: 1032, y: 392, w: 120, h: 120 },
  wheel: { x: 1178, y: 452, r: 46 },
  lamp: { x: 512, y: 384, w: 56, h: 66 },
};

export const HOTSPOTS = [
  { id: 'padlock', label: '1 · chained padlock', rect: ROOM.padlock },
  { id: 'keypad', label: '2 · tide keypad', rect: ROOM.keypadPanel },
  { id: 'dial', label: '3 · symbol dial', rect: ROOM.dialPanel },
  { id: 'wheel', label: 'great door wheel', circle: ROOM.wheel },
  { id: 'painting', label: 'tide painting — a clue?', rect: ROOM.painting },
  { id: 'books', label: 'bookmarked volumes', rect: ROOM.bookshelf },
  { id: 'clock', label: 'tide clock', circle: ROOM.clock },
  { id: 'porthole', label: 'porthole — water rising', circle: ROOM.porthole },
  { id: 'desk', label: "keeper's desk", rect: ROOM.desk },
  { id: 'chest', label: 'sea chest', rect: ROOM.chest },
  { id: 'rug', label: 'curling rug', rect: ROOM.rug },
  { id: 'lamp', label: 'oil lamp', rect: ROOM.lamp },
];

export function hotspotAt(px, py) {
  for (const spot of HOTSPOTS) {
    if (spot.rect) {
      const r = spot.rect;
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return spot;
    } else if (spot.circle) {
      const c = spot.circle;
      if ((px - c.x) ** 2 + (py - c.y) ** 2 <= c.r ** 2) return spot;
    }
  }
  return null;
}

export function hotspotCenter(spot) {
  if (spot.rect) return { x: spot.rect.x + spot.rect.w / 2, y: spot.rect.y + spot.rect.h / 2 };
  return { x: spot.circle.x, y: spot.circle.y };
}
