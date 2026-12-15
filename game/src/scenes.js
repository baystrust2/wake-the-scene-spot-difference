// The 24 scenes of Wake the Scene. Every scene is drawn by code from a
// seed: a layered backdrop (sky, distant shapes, ground) plus a cast of
// hand-drawn vector objects. The right-hand panel starts as an exact copy;
// differences.js then changes a few objects, and each object the player
// finds "wakes up" — it glows, sparkles and animates.
import { makeRng, rngInt, rngPick, rngRange, shuffled } from './random.js';

export const PANEL_W = 560;
export const PANEL_H = 452;

export const OBJECT_KINDS = [
  'sun', 'moon', 'cloud', 'bird', 'kite', 'balloon', 'star', 'planet', 'rocket',
  'house', 'tree', 'pine', 'flower', 'mushroom', 'lantern', 'lamp', 'flag', 'sign',
  'boat', 'fish', 'coral', 'shell', 'cup', 'book', 'key', 'gem', 'umbrella',
  'snowman', 'pumpkin', 'clock', 'train', 'cat', 'butterfly', 'cactus', 'telescope',
];

// Each scene: name, sky gradient, ground colour, backdrop style, object pool.
export const SCENES = [
  { id: 1, name: 'Harbor Dawn', sky: ['#ffd9a0', '#ff9e7d'], ground: '#2e7fa8', back: 'sea', pool: ['sun', 'boat', 'bird', 'cloud', 'flag', 'fish', 'shell', 'lantern', 'house', 'kite'] },
  { id: 2, name: 'Night Market', sky: ['#1d2350', '#4a2b6b'], ground: '#3a2b4f', back: 'town', pool: ['moon', 'lantern', 'star', 'sign', 'cup', 'flag', 'cat', 'umbrella', 'book', 'gem'] },
  { id: 3, name: 'Cottage Garden', sky: ['#aee7ff', '#e8fbff'], ground: '#5dbb63', back: 'hills', pool: ['sun', 'house', 'tree', 'flower', 'butterfly', 'mushroom', 'bird', 'cloud', 'cat', 'umbrella'] },
  { id: 4, name: 'Old Station', sky: ['#f7c873', '#e88f5a'], ground: '#8a6a4f', back: 'town', pool: ['train', 'clock', 'sign', 'lamp', 'house', 'bird', 'cloud', 'book', 'flag', 'tree'] },
  { id: 5, name: 'Bakery Window', sky: ['#ffe3ec', '#ffc2d4'], ground: '#b08968', back: 'town', pool: ['cup', 'sign', 'house', 'flower', 'cat', 'clock', 'book', 'lantern', 'gem', 'umbrella'] },
  { id: 6, name: 'Coral Reef', sky: ['#0b5e7a', '#17a2b8'], ground: '#0e7490', back: 'sea', pool: ['fish', 'coral', 'shell', 'star', 'gem', 'boat', 'telescope', 'key', 'flower', 'bird'] },
  { id: 7, name: 'Observatory Hill', sky: ['#0b1030', '#26306e'], ground: '#232946', back: 'hills', pool: ['moon', 'star', 'planet', 'telescope', 'house', 'rocket', 'pine', 'lantern', 'cloud', 'gem'] },
  { id: 8, name: 'Autumn Park', sky: ['#ffd29d', '#ffb37d'], ground: '#c97b3f', back: 'hills', pool: ['tree', 'pumpkin', 'bird', 'mushroom', 'kite', 'cloud', 'lamp', 'cat', 'book', 'umbrella'] },
  { id: 9, name: 'Snow Village', sky: ['#cfe8ff', '#eef7ff'], ground: '#eef4fb', back: 'town', pool: ['snowman', 'house', 'pine', 'lantern', 'star', 'cat', 'sign', 'cloud', 'tree', 'flag'] },
  { id: 10, name: 'Desert Oasis', sky: ['#ffd98a', '#ffab6b'], ground: '#e8b04b', back: 'hills', pool: ['sun', 'cactus', 'palm', 'house', 'bird', 'gem', 'key', 'cloud', 'flower', 'sign'] },
  { id: 11, name: 'Rainy Lane', sky: ['#7d8aa5', '#aebfd6'], ground: '#5b6b7f', back: 'town', pool: ['umbrella', 'house', 'lamp', 'cat', 'cloud', 'boat', 'flower', 'sign', 'book', 'bird'] },
  { id: 12, name: 'Balloon Festival', sky: ['#8ec9ff', '#d9f2ff'], ground: '#7ec850', back: 'hills', pool: ['balloon', 'kite', 'cloud', 'bird', 'flag', 'tree', 'house', 'sun', 'butterfly', 'flower'] },
  { id: 13, name: 'Library Nook', sky: ['#5b3a29', '#7a4e2d'], ground: '#4a2f1d', back: 'town', pool: ['book', 'lamp', 'cup', 'clock', 'cat', 'key', 'gem', 'sign', 'flower', 'telescope'] },
  { id: 14, name: 'Lighthouse Point', sky: ['#ff9e7d', '#ffd9a0'], ground: '#2e7fa8', back: 'sea', pool: ['house', 'boat', 'bird', 'star', 'shell', 'fish', 'flag', 'lantern', 'cloud', 'gem'] },
  { id: 15, name: 'Spring Meadow', sky: ['#b8ecff', '#f2ffe8'], ground: '#6fce62', back: 'hills', pool: ['flower', 'butterfly', 'tree', 'bird', 'mushroom', 'kite', 'sun', 'cloud', 'cat', 'balloon'] },
  { id: 16, name: 'Toy Workshop', sky: ['#ffe8b3', '#ffd1a9'], ground: '#a47148', back: 'town', pool: ['train', 'key', 'gem', 'book', 'clock', 'balloon', 'star', 'sign', 'cat', 'cup'] },
  { id: 17, name: 'Moonlit Pier', sky: ['#141b3d', '#2b3a6e'], ground: '#1d4e6e', back: 'sea', pool: ['moon', 'boat', 'lantern', 'fish', 'star', 'bird', 'shell', 'flag', 'house', 'gem'] },
  { id: 18, name: 'Orchard Rows', sky: ['#a8e6ff', '#fff3c9'], ground: '#57a64b', back: 'hills', pool: ['tree', 'flower', 'bird', 'butterfly', 'mushroom', 'house', 'kite', 'sun', 'cat', 'umbrella'] },
  { id: 19, name: 'Carnival Row', sky: ['#2b1b4d', '#6b2b6e'], ground: '#3d2b5c', back: 'town', pool: ['balloon', 'lantern', 'star', 'sign', 'flag', 'gem', 'cup', 'cat', 'kite', 'clock'] },
  { id: 20, name: 'Glacier Bay', sky: ['#bfe3ff', '#e8f6ff'], ground: '#7fb6d9', back: 'sea', pool: ['snowman', 'boat', 'pine', 'bird', 'star', 'fish', 'house', 'cloud', 'gem', 'flag'] },
  { id: 21, name: 'Rooftop Dusk', sky: ['#ff8f6b', '#5b3a7a'], ground: '#3a2b4f', back: 'town', pool: ['house', 'cat', 'lantern', 'bird', 'moon', 'star', 'flag', 'telescope', 'sign', 'flower'] },
  { id: 22, name: 'Mushroom Hollow', sky: ['#1e4d3a', '#3a7a52'], ground: '#2b5c3f', back: 'hills', pool: ['mushroom', 'flower', 'butterfly', 'lantern', 'tree', 'gem', 'key', 'bird', 'cat', 'star'] },
  { id: 23, name: 'Rocket Fair', sky: ['#0d1440', '#33448c'], ground: '#26306e', back: 'hills', pool: ['rocket', 'planet', 'star', 'moon', 'flag', 'balloon', 'telescope', 'sign', 'gem', 'kite'] },
  { id: 24, name: 'Grand Finale Bay', sky: ['#ffd9a0', '#ff8f6b'], ground: '#2e7fa8', back: 'sea', pool: ['sun', 'boat', 'balloon', 'lantern', 'house', 'bird', 'fish', 'flag', 'kite', 'gem'] },
];

const PALETTES = [
  ['#e63946', '#f4a261', '#2a9d8f', '#e9c46a', '#4361ee', '#ef476f'],
  ['#ffd166', '#06d6a0', '#118ab2', '#ef476f', '#ff8fa3', '#8ac926'],
  ['#ff6b6b', '#4ecdc4', '#ffe66d', '#6a4c93', '#ff9f1c', '#2ec4b6'],
  ['#f72585', '#4cc9f0', '#ffd60a', '#80ed99', '#ff8500', '#7209b7'],
];

export function diffCountForScene(sceneId) {
  if (sceneId <= 8) return 7;
  if (sceneId <= 16) return 9;
  return 12;
}
export function totalDifferences() {
  return SCENES.reduce((n, s) => n + diffCountForScene(s.id), 0);
}

// Build the base cast of a scene: 16-20 objects on a jittered slot grid so
// panels are dense and every object has room to be changed fairly.
const SKY_KINDS = new Set(['sun', 'moon', 'cloud', 'bird', 'kite', 'balloon', 'star', 'planet', 'rocket', 'butterfly']);
const WATER_KINDS = new Set(['fish', 'boat', 'coral', 'shell']);
function zoneOf(kind, scene) {
  if (SKY_KINDS.has(kind)) return 0;
  if (WATER_KINDS.has(kind) && scene.back === 'sea') return 2;
  return 1;
}

export function buildSceneObjects(scene, seed) {
  const rng = makeRng(seed);
  const palette = PALETTES[scene.id % PALETTES.length];
  const kinds = shuffled(rng, scene.pool.concat(scene.pool)).slice(0, 18);
  const objects = [];
  const cols = 6;
  const cellW = PANEL_W / cols;
  const rowY = [86, 212, 336];
  // Zone-aware slots: sky things fly, ground things stand, sea things swim.
  const zoneSlots = [shuffled(rng, [0, 1, 2, 3, 4, 5]), shuffled(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), shuffled(rng, [0, 1, 2, 3, 4, 5])];
  const zoneUsed = [0, 0, 0];
  kinds.forEach((kind, i) => {
    let zone = zoneOf(kind, scene);
    if (zone === 1 && zoneUsed[1] >= 6) zone = 2;
    if (zoneUsed[zone] >= zoneSlots[zone].length) zone = zoneUsed[1] < 12 ? 1 : 2;
    const slotIdx = zoneSlots[zone][zoneUsed[zone] % zoneSlots[zone].length];
    zoneUsed[zone] += 1;
    const col = zone === 1 ? slotIdx % cols : slotIdx;
    const subRow = zone === 1 ? Math.floor(slotIdx / cols) : 0;
    const cx = col * cellW + cellW / 2 + rngRange(rng, -13, 13);
    const cy = rowY[zone] + subRow * 62 + rngRange(rng, -9, 9);
    objects.push({
      id: i, kind, x: Math.round(cx), y: Math.round(cy),
      s: rngRange(rng, 1.05, 1.45), color: rngPick(rng, palette),
      color2: rngPick(rng, palette), flip: rng() < 0.3 ? -1 : 1,
      text: String(rngInt(rng, 2, 9)), awake: false, seed: rngInt(rng, 1, 99999),
    });
  });
  // A few tiny background details that are never differences, for richness.
  const details = [];
  for (let i = 0; i < 26; i++) {
    details.push({ x: rngRange(rng, 8, PANEL_W - 8), y: rngRange(rng, 8, PANEL_H - 8), r: rngRange(rng, 1.2, 3.2), a: rngRange(rng, 0.15, 0.5) });
  }
  return { objects, details };
}

function circle(ctx, x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); }
function rect(ctx, x, y, w, h, fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
function tri(ctx, x1, y1, x2, y2, x3, y3, fill) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
function line(ctx, x1, y1, x2, y2, stroke, w) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = stroke; ctx.lineWidth = w || 3; ctx.lineCap = 'round'; ctx.stroke(); }
function star5(ctx, x, y, r, fill) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad; const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}

const DRAW = {
  sun(ctx, o, t) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 + (o.awake ? t * 0.4 : 0); ctx.beginPath(); ctx.moveTo(Math.cos(a) * 24, Math.sin(a) * 24); ctx.lineTo(Math.cos(a) * 33, Math.sin(a) * 33); ctx.stroke(); }
    circle(ctx, 0, 0, 20, '#ffd60a'); circle(ctx, -6, -3, 3, '#7a4e00'); circle(ctx, 6, -3, 3, '#7a4e00');
    ctx.beginPath(); ctx.arc(0, 3, 8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.strokeStyle = '#7a4e00'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  },
  moon(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    ctx.beginPath(); ctx.arc(0, 0, 19, Math.PI * 0.35, Math.PI * 1.65);
    ctx.quadraticCurveTo(4, 0, 13, -15); ctx.closePath(); ctx.fillStyle = '#f4f1de'; ctx.fill();
    circle(ctx, -8, 6, 3, '#d9d4bd'); circle(ctx, -3, -9, 2.2, '#d9d4bd');
    ctx.restore();
  },
  cloud(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    circle(ctx, -16, 4, 13, '#ffffff'); circle(ctx, 2, -4, 17, '#ffffff'); circle(ctx, 18, 5, 12, '#ffffff'); rect(ctx, -16, 2, 36, 12, '#ffffff');
    circle(ctx, -4, 1, 2.4, '#5b6b7f'); circle(ctx, 6, 1, 2.4, '#5b6b7f');
    ctx.restore();
  },
  bird(ctx, o, t) {
    ctx.save(); ctx.translate(o.x, o.y + (o.awake ? Math.sin(t * 6) * 3 : 0)); ctx.scale(o.flip * o.s, o.s);
    ctx.beginPath(); ctx.ellipse(0, 0, 18, 12, 0, 0, Math.PI * 2); ctx.fillStyle = o.color; ctx.fill();
    circle(ctx, 13, -8, 8, o.color); tri(ctx, 20, -8, 30, -5, 20, -2, '#ffb703');
    circle(ctx, 15, -9, 2, '#14213d');
    ctx.beginPath(); ctx.ellipse(-3, 1, 10, 6, -0.4, 0, Math.PI * 2); ctx.fillStyle = o.color2; ctx.fill();
    tri(ctx, -16, -2, -28, -9, -26, 3, o.color2);
    ctx.restore();
  },
  kite(ctx, o, t) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s); ctx.rotate(o.awake ? Math.sin(t * 2) * 0.12 : 0.08);
    tri(ctx, 0, -22, 15, 0, 0, 0, o.color); tri(ctx, 0, -22, -15, 0, 0, 0, o.color2);
    tri(ctx, 0, 24, 15, 0, 0, 0, o.color2); tri(ctx, 0, 24, -15, 0, 0, 0, o.color);
    line(ctx, 0, 24, 4, 40, '#ffffff', 2); tri(ctx, 2, 30, 10, 34, 3, 38, o.color);
    ctx.restore();
  },
  balloon(ctx, o, t) {
    ctx.save(); ctx.translate(o.x, o.y + (o.awake ? Math.sin(t * 1.6) * 4 : 0)); ctx.scale(o.flip * o.s, o.s);
    ctx.beginPath(); ctx.ellipse(0, -8, 17, 21, 0, 0, Math.PI * 2); ctx.fillStyle = o.color; ctx.fill();
    ctx.beginPath(); ctx.ellipse(-6, -14, 6, 10, -0.3, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
    tri(ctx, -4, 12, 4, 12, 0, 18, o.color2); line(ctx, 0, 18, 3, 30, '#ffffff', 2);
    ctx.restore();
  },
  star(ctx, o, t) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s); ctx.rotate(o.awake ? t * 0.8 : 0);
    star5(ctx, 0, 0, 19, o.color); star5(ctx, 0, 0, 9, '#fff3b0');
    ctx.restore();
  },
  planet(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    circle(ctx, 0, 0, 17, o.color); circle(ctx, -6, -5, 4, 'rgba(255,255,255,0.35)'); circle(ctx, 7, 6, 3, 'rgba(0,0,0,0.18)');
    ctx.beginPath(); ctx.ellipse(0, 4, 30, 8, -0.25, 0, Math.PI * 2); ctx.strokeStyle = o.color2; ctx.lineWidth = 5; ctx.stroke();
    ctx.restore();
  },
  rocket(ctx, o, t) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s); ctx.rotate(0.5);
    ctx.beginPath(); ctx.ellipse(0, 0, 11, 22, 0, 0, Math.PI * 2); ctx.fillStyle = '#f1faee'; ctx.fill();
    tri(ctx, -11, 8, -20, 22, -8, 20, o.color); tri(ctx, 11, 8, 20, 22, 8, 20, o.color);
    circle(ctx, 0, -6, 6, '#4cc9f0'); circle(ctx, 0, -6, 3, '#caf0f8');
    tri(ctx, -6, 20, 6, 20, 0, 32 + (o.awake ? Math.sin(t * 14) * 3 : 0), '#ff8500');
    ctx.restore();
  },
  house(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    rect(ctx, -20, -2, 40, 26, o.color); tri(ctx, -26, -2, 26, -2, 0, -24, o.color2);
    rect(ctx, -5, 8, 10, 16, '#5b3a29'); circle(ctx, 2, 16, 1.8, '#ffd60a');
    rect(ctx, -16, 4, 9, 9, o.awake ? '#ffe66d' : '#caf0f8'); rect(ctx, 8, 4, 9, 9, o.awake ? '#ffe66d' : '#caf0f8');
    rect(ctx, 10, -20, 7, 12, '#8a6a4f');
    ctx.restore();
  },
  tree(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    rect(ctx, -4, 4, 8, 20, '#7a4e2d');
    circle(ctx, 0, -12, 19, o.color); circle(ctx, -14, -2, 12, o.color); circle(ctx, 14, -2, 12, o.color);
    circle(ctx, -8, -14, 3.4, '#e63946'); circle(ctx, 7, -8, 3.4, '#e63946'); circle(ctx, 1, -20, 3.4, '#e63946');
    ctx.restore();
  },
  pine(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    rect(ctx, -3, 12, 6, 12, '#7a4e2d');
    tri(ctx, -17, 14, 17, 14, 0, -6, o.color); tri(ctx, -13, 2, 13, 2, 0, -16, o.color); tri(ctx, -9, -9, 9, -9, 0, -25, o.color);
    star5(ctx, 0, -26, 5, '#ffd60a');
    ctx.restore();
  },
  flower(ctx, o, t) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s); ctx.rotate(o.awake ? Math.sin(t * 3) * 0.1 : 0);
    line(ctx, 0, 22, 0, 2, '#2d9d5f', 4);
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; circle(ctx, Math.cos(a) * 10, -8 + Math.sin(a) * 10, 7, o.color); }
    circle(ctx, 0, -8, 6, '#ffd60a');
    ctx.beginPath(); ctx.ellipse(7, 12, 7, 3.4, -0.5, 0, Math.PI * 2); ctx.fillStyle = '#2d9d5f'; ctx.fill();
    ctx.restore();
  },
  mushroom(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    rect(ctx, -6, 0, 12, 18, '#f4f1de');
    ctx.beginPath(); ctx.arc(0, 2, 20, Math.PI, 0); ctx.fillStyle = o.color; ctx.fill();
    circle(ctx, -9, -7, 3.6, '#ffffff'); circle(ctx, 6, -11, 2.8, '#ffffff'); circle(ctx, 11, -3, 2.2, '#ffffff');
    ctx.restore();
  },
  lantern(ctx, o, t) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    line(ctx, 0, -26, 0, -16, '#3a2b4f', 3);
    const glow = o.awake ? 0.55 + Math.sin(t * 7) * 0.15 : 0.25;
    circle(ctx, 0, 0, 24, `rgba(255,214,102,${glow * 0.5})`);
    ctx.beginPath(); ctx.ellipse(0, 0, 14, 17, 0, 0, Math.PI * 2); ctx.fillStyle = o.color; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, 7, 17, 0, 0, Math.PI * 2); ctx.stroke();
    rect(ctx, -7, -19, 14, 4, '#3a2b4f'); rect(ctx, -7, 15, 14, 4, '#3a2b4f');
    line(ctx, 0, 19, 0, 27, o.color2, 3);
    ctx.restore();
  },
  lamp(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    line(ctx, 0, 24, 0, -8, '#2b2d42', 5);
    circle(ctx, 0, -14, 10, o.awake ? '#ffe66d' : '#f4f1de');
    if (o.awake) circle(ctx, 0, -14, 18, 'rgba(255,230,109,0.35)');
    tri(ctx, -12, -20, 12, -20, 0, -28, o.color); rect(ctx, -9, 22, 18, 4, '#2b2d42');
    ctx.restore();
  },
  flag(ctx, o, t) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    line(ctx, -10, 24, -10, -24, '#5b3a29', 4); circle(ctx, -10, -26, 3.4, '#ffd60a');
    const wave = o.awake ? Math.sin(t * 5) * 3 : 0;
    ctx.beginPath(); ctx.moveTo(-10, -24); ctx.quadraticCurveTo(4, -27 + wave, 18, -21 + wave); ctx.quadraticCurveTo(4, -14, -10, -12); ctx.closePath(); ctx.fillStyle = o.color; ctx.fill();
    star5(ctx, 2, -18 + wave * 0.4, 5, '#ffffff');
    ctx.restore();
  },
  sign(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    rect(ctx, -3, 2, 6, 22, '#7a4e2d');
    ctx.fillStyle = o.color; ctx.beginPath(); ctx.roundRect(-22, -18, 44, 22, 5); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(o.text, 0, -6);
    ctx.restore();
  },
  boat(ctx, o, t) {
    ctx.save(); ctx.translate(o.x, o.y + (o.awake ? Math.sin(t * 2.2) * 2.5 : 0)); ctx.scale(o.flip * o.s, o.s);
    tri(ctx, -24, 10, 24, 10, 15, 22, o.color); rect(ctx, -24, 6, 48, 5, o.color2);
    line(ctx, 0, 6, 0, -24, '#5b3a29', 4);
    tri(ctx, 2, -24, 2, 4, 20, 4, '#ffffff'); tri(ctx, -2, -18, -2, 4, -15, 4, o.color2);
    ctx.restore();
  },
  fish(ctx, o, t) {
    ctx.save(); ctx.translate(o.x, o.y + (o.awake ? Math.sin(t * 4) * 3 : 0)); ctx.scale(o.flip * o.s, o.s);
    ctx.beginPath(); ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2); ctx.fillStyle = o.color; ctx.fill();
    tri(ctx, -18, 0, -30, -10, -30, 10, o.color2);
    circle(ctx, 11, -3, 3, '#14213d'); circle(ctx, 12, -4, 1.1, '#ffffff');
    ctx.beginPath(); ctx.arc(4, 0, 8, -1, 1); ctx.strokeStyle = o.color2; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  },
  coral(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    ctx.strokeStyle = o.color; ctx.lineWidth = 6; ctx.lineCap = 'round';
    line(ctx, 0, 20, 0, -8, o.color, 7); line(ctx, 0, 2, -12, -10, o.color, 5); line(ctx, 0, -2, 12, -14, o.color, 5);
    line(ctx, -12, -10, -16, -19, o.color, 4); line(ctx, 12, -14, 17, -22, o.color, 4);
    circle(ctx, 0, -10, 4, o.color2); circle(ctx, -16, -20, 3.4, o.color2); circle(ctx, 17, -23, 3.4, o.color2);
    ctx.restore();
  },
  shell(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fillStyle = o.color; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(2, 1, 11, 0.4, 5.2); ctx.stroke();
    ctx.beginPath(); ctx.arc(3, 1, 6, 0.4, 5.6); ctx.stroke();
    circle(ctx, 3, 1, 2.4, o.color2);
    tri(ctx, -14, 8, -20, 15, -8, 14, o.color2);
    ctx.restore();
  },
  cup(ctx, o, t) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    ctx.fillStyle = o.color; ctx.beginPath(); ctx.roundRect(-14, -8, 26, 24, 4); ctx.fill();
    ctx.beginPath(); ctx.arc(16, 3, 8, -1.2, 1.2); ctx.strokeStyle = o.color; ctx.lineWidth = 4; ctx.stroke();
    rect(ctx, -14, -12, 26, 5, o.color2);
    if (o.awake) { ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-6, -16); ctx.quadraticCurveTo(-9, -22, -6, -27 + Math.sin(t * 3) * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(4, -16); ctx.quadraticCurveTo(1, -22, 4, -27); ctx.stroke(); }
    ctx.restore();
  },
  book(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s); ctx.rotate(-0.08);
    rect(ctx, -16, -18, 32, 38, o.color); rect(ctx, -16, -18, 6, 38, o.color2);
    rect(ctx, -6, -11, 17, 4, 'rgba(255,255,255,0.85)'); rect(ctx, -6, -3, 13, 4, 'rgba(255,255,255,0.6)');
    star5(ctx, 3, 10, 6, '#ffd60a');
    ctx.restore();
  },
  key(ctx, o, t) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s); ctx.rotate(o.awake ? Math.sin(t * 2) * 0.15 : -0.4);
    ctx.beginPath(); ctx.arc(-10, 0, 9, 0, Math.PI * 2); ctx.strokeStyle = o.color; ctx.lineWidth = 5; ctx.stroke();
    line(ctx, -2, 0, 20, 0, o.color, 5); line(ctx, 14, 0, 14, 8, o.color, 4); line(ctx, 20, 0, 20, 10, o.color, 4);
    ctx.restore();
  },
  gem(ctx, o, t) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    tri(ctx, -16, -6, 16, -6, 0, 20, o.color); tri(ctx, -16, -6, 0, 20, -7, -6, 'rgba(255,255,255,0.25)');
    ctx.beginPath(); ctx.moveTo(-16, -6); ctx.lineTo(-7, -16); ctx.lineTo(7, -16); ctx.lineTo(16, -6); ctx.closePath(); ctx.fillStyle = o.color2; ctx.fill();
    if (o.awake) star5(ctx, 9, -13, 5 + Math.sin(t * 6) * 1.4, '#ffffff');
    ctx.restore();
  },
  umbrella(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    ctx.beginPath(); ctx.arc(0, 2, 24, Math.PI, 0); ctx.fillStyle = o.color; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 2, 24, Math.PI, 0); ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(-12, 2); ctx.lineTo(12, 2); ctx.closePath(); ctx.fill();
    line(ctx, 0, -22, 0, 18, '#3a2b4f', 4);
    ctx.beginPath(); ctx.arc(4, 18, 4, 0, Math.PI); ctx.strokeStyle = '#3a2b4f'; ctx.lineWidth = 3.4; ctx.stroke();
    ctx.restore();
  },
  snowman(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    circle(ctx, 0, 12, 15, '#ffffff'); circle(ctx, 0, -10, 11, '#ffffff');
    circle(ctx, -4, -12, 1.8, '#14213d'); circle(ctx, 4, -12, 1.8, '#14213d');
    tri(ctx, 0, -9, 11, -7, 0, -5, '#ff8500');
    rect(ctx, -8, -24, 16, 4, o.color); rect(ctx, -5, -32, 10, 9, o.color);
    circle(ctx, 0, 8, 2, '#14213d'); circle(ctx, 0, 15, 2, '#14213d');
    line(ctx, -12, 6, -22, -3, '#7a4e2d', 3.4); line(ctx, 12, 6, 22, -3, '#7a4e2d', 3.4);
    ctx.restore();
  },
  pumpkin(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    ctx.beginPath(); ctx.ellipse(0, 2, 20, 16, 0, 0, Math.PI * 2); ctx.fillStyle = o.color; ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 2, 11, 16, 0, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2.4; ctx.stroke();
    rect(ctx, -3, -20, 6, 8, '#2d9d5f');
    tri(ctx, -9, -2, -3, -2, -6, 4, '#3a2b00'); tri(ctx, 3, -2, 9, -2, 6, 4, '#3a2b00');
    ctx.beginPath(); ctx.arc(0, 6, 8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.strokeStyle = '#3a2b00'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  },
  clock(ctx, o, t) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    circle(ctx, 0, 0, 20, '#ffffff'); ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.strokeStyle = o.color; ctx.lineWidth = 5; ctx.stroke();
    const mins = o.awake ? t * 0.6 : 0.8;
    line(ctx, 0, 0, Math.cos(-1.2) * 10, Math.sin(-1.2) * 10, '#14213d', 3.6);
    line(ctx, 0, 0, Math.cos(mins) * 14, Math.sin(mins) * 14, '#14213d', 2.6);
    circle(ctx, 0, 0, 2.6, o.color);
    ctx.restore();
  },
  train(ctx, o, t) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    rect(ctx, -24, -8, 34, 16, o.color); rect(ctx, 10, -16, 14, 24, o.color2);
    rect(ctx, 13, -13, 8, 8, '#caf0f8'); rect(ctx, -19, -19, 7, 11, '#2b2d42');
    if (o.awake) { circle(ctx, -16, -26 - (t * 8 % 8), 4.4, 'rgba(255,255,255,0.8)'); circle(ctx, -11, -30 - (t * 8 % 8), 3.4, 'rgba(255,255,255,0.6)'); }
    circle(ctx, -14, 12, 6, '#2b2d42'); circle(ctx, 2, 12, 6, '#2b2d42'); circle(ctx, 16, 12, 6, '#2b2d42');
    circle(ctx, -14, 12, 2.2, '#ffd60a'); circle(ctx, 16, 12, 2.2, '#ffd60a');
    ctx.restore();
  },
  cat(ctx, o, t) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    ctx.beginPath(); ctx.ellipse(0, 6, 17, 12, 0, 0, Math.PI * 2); ctx.fillStyle = o.color; ctx.fill();
    circle(ctx, 12, -6, 10, o.color);
    tri(ctx, 4, -13, 7, -21, 11, -13, o.color); tri(ctx, 13, -14, 17, -21, 19, -12, o.color);
    circle(ctx, 9, -7, 1.8, '#14213d'); circle(ctx, 16, -7, 1.8, '#14213d');
    ctx.beginPath(); ctx.arc(-15, 2, 8, 1.2, 3.4); ctx.strokeStyle = o.color; ctx.lineWidth = 4.4; ctx.stroke();
    if (o.awake) { ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.6; line(ctx, 18, -4, 26, -5 + Math.sin(t * 5), 'rgba(255,255,255,0.7)', 1.6); }
    ctx.restore();
  },
  butterfly(ctx, o, t) {
    ctx.save(); ctx.translate(o.x, o.y + (o.awake ? Math.sin(t * 5) * 3 : 0)); ctx.scale(o.flip * o.s, o.s);
    const flap = o.awake ? Math.abs(Math.sin(t * 10)) * 0.5 + 0.4 : 0.85;
    ctx.beginPath(); ctx.ellipse(-11 * flap, -4, 11, 7, -0.5, 0, Math.PI * 2); ctx.fillStyle = o.color; ctx.fill();
    ctx.beginPath(); ctx.ellipse(11 * flap, -4, 11, 7, 0.5, 0, Math.PI * 2); ctx.fillStyle = o.color; ctx.fill();
    ctx.beginPath(); ctx.ellipse(-9 * flap, 7, 8, 5.4, 0.4, 0, Math.PI * 2); ctx.fillStyle = o.color2; ctx.fill();
    ctx.beginPath(); ctx.ellipse(9 * flap, 7, 8, 5.4, -0.4, 0, Math.PI * 2); ctx.fillStyle = o.color2; ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 1, 3.4, 11, 0, 0, Math.PI * 2); ctx.fillStyle = '#2b2d42'; ctx.fill();
    ctx.restore();
  },
  cactus(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    ctx.fillStyle = o.color; ctx.beginPath(); ctx.roundRect(-7, -24, 14, 46, 7); ctx.fill();
    ctx.beginPath(); ctx.roundRect(-19, -10, 8, 18, 4); ctx.fill(); ctx.beginPath(); ctx.roundRect(11, -16, 8, 20, 4); ctx.fill();
    circle(ctx, 0, -27, 5, o.color2); circle(ctx, 0, -27, 2.2, '#ffd60a');
    ctx.restore();
  },
  palm(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    ctx.beginPath(); ctx.moveTo(0, 24); ctx.quadraticCurveTo(4, 0, 10, -16); ctx.strokeStyle = '#8a6a4f'; ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = o.color; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const a = -2.6 + i * 0.55; ctx.beginPath(); ctx.moveTo(10, -16); ctx.quadraticCurveTo(10 + Math.cos(a) * 14, -16 + Math.sin(a) * 12 - 4, 10 + Math.cos(a) * 24, -16 + Math.sin(a) * 18 + 6); ctx.stroke(); }
    circle(ctx, 7, -13, 3.6, '#7a4e2d'); circle(ctx, 13, -12, 3.6, '#7a4e2d');
    ctx.restore();
  },
  telescope(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip * o.s, o.s);
    ctx.save(); ctx.rotate(-0.5); rect(ctx, -20, -5, 38, 10, o.color); rect(ctx, 14, -6.4, 8, 12.8, o.color2); ctx.restore();
    line(ctx, 0, 2, -11, 24, '#2b2d42', 4); line(ctx, 0, 2, 11, 24, '#2b2d42', 4); line(ctx, 0, 2, 0, 24, '#2b2d42', 4);
    star5(ctx, 20, -18, 5, '#ffd60a');
    ctx.restore();
  },
};

export function drawBackdrop(ctx, scene, details, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  grad.addColorStop(0, scene.sky[0]); grad.addColorStop(1, scene.sky[1]);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  // distant layer
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  if (scene.back === 'hills') {
    ctx.beginPath(); ctx.moveTo(0, 300);
    ctx.quadraticCurveTo(120, 230, 260, 292); ctx.quadraticCurveTo(400, 350, PANEL_W, 270);
    ctx.lineTo(PANEL_W, PANEL_H); ctx.lineTo(0, PANEL_H); ctx.closePath(); ctx.fill();
  } else if (scene.back === 'town') {
    const heights = [150, 210, 120, 240, 170, 200, 130, 220];
    heights.forEach((h, i) => ctx.fillRect(i * 72 - 6, 330 - h, 62, h + 60));
    ctx.fillStyle = 'rgba(255,230,150,0.5)';
    for (let i = 0; i < 24; i++) ctx.fillRect(14 + (i * 67) % 520, 180 + (i * 41) % 130, 6, 8);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 3;
    for (let r = 0; r < 4; r++) {
      ctx.beginPath();
      for (let x = 0; x <= PANEL_W; x += 16) {
        const y = 318 + r * 30 + Math.sin(x / 34 + t * 1.4 + r) * 4;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  ctx.fillStyle = scene.ground;
  ctx.beginPath(); ctx.moveTo(0, PANEL_H - 64);
  ctx.quadraticCurveTo(PANEL_W / 2, PANEL_H - 84, PANEL_W, PANEL_H - 60);
  ctx.lineTo(PANEL_W, PANEL_H); ctx.lineTo(0, PANEL_H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (const d of details) { ctx.globalAlpha = d.a; circle(ctx, d.x, d.y, d.r, '#ffffff'); }
  ctx.globalAlpha = 1;
}

export function drawObject(ctx, obj, t) {
  const fn = DRAW[obj.kind] || DRAW.star;
  if (obj.awake) {
    const pulse = 30 + Math.sin(t * 4 + obj.seed) * 4;
    const g = ctx.createRadialGradient(obj.x, obj.y, 4, obj.x, obj.y, pulse + 14);
    g.addColorStop(0, 'rgba(255,240,170,0.55)'); g.addColorStop(1, 'rgba(255,240,170,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(obj.x, obj.y, pulse + 14, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 3; i++) {
      const a = t * 2 + (i * Math.PI * 2) / 3 + obj.seed;
      star5(ctx, obj.x + Math.cos(a) * 26, obj.y + Math.sin(a) * 22, 3.6, '#fff3b0');
    }
  }
  fn(ctx, obj, t);
}
