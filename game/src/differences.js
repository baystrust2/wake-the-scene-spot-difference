// The difference engine: seven ways a picture can change. Each round picks
// fair targets (spread out, big enough to click, never overlapping) and
// applies one change per target to the right-hand copy. A difference knows
// where it lives, so a click on either panel can find it.
import { makeRng, rngPick, shuffled } from './random.js';

export const DIFF_TYPES = ['missing', 'added', 'colour', 'moved', 'resized', 'flipped', 'text'];
export const DIFF_LABELS = {
  missing: 'Something vanished', added: 'Something appeared', colour: 'A colour changed',
  moved: 'Something moved', resized: 'Something grew or shrank', flipped: 'Something flipped',
  text: 'A number changed',
};

const SWAP_COLOURS = ['#e63946', '#4361ee', '#ffd60a', '#06d6a0', '#ef476f', '#ff8500', '#7209b7', '#2ec4b6'];

function cloneObjects(objects) {
  return objects.map((o) => ({ ...o }));
}

function applyChange(right, target, type, rng, scene) {
  const obj = right.find((o) => o.id === target.id);
  switch (type) {
    case 'missing':
      obj.hidden = true;
      return { x: target.x, y: target.y, r: 34 };
    case 'added': {
      const extra = {
        id: 1000 + target.id, kind: rngPick(rng, scene.pool),
        x: Math.max(40, Math.min(520, target.x + (rng() < 0.5 ? -52 : 52))),
        y: Math.max(50, Math.min(400, target.y + (rng() < 0.5 ? -40 : 40))),
        s: 1, color: rngPick(rng, SWAP_COLOURS), color2: rngPick(rng, SWAP_COLOURS),
        flip: 1, text: '7', awake: false, seed: 777 + target.id,
      };
      right.push(extra);
      return { x: extra.x, y: extra.y, r: 34, addedId: extra.id };
    }
    case 'colour': {
      let c = rngPick(rng, SWAP_COLOURS);
      if (c === obj.color) c = SWAP_COLOURS[(SWAP_COLOURS.indexOf(c) + 3) % SWAP_COLOURS.length];
      obj.color = c;
      return { x: target.x, y: target.y, r: 34 };
    }
    case 'moved': {
      const dx = rng() < 0.5 ? -46 : 46;
      obj.x = Math.max(36, Math.min(524, obj.x + dx));
      obj.y = Math.max(44, Math.min(404, obj.y + (rng() < 0.5 ? -26 : 26)));
      return { x: target.x, y: target.y, r: 40, altX: obj.x, altY: obj.y };
    }
    case 'resized':
      obj.s = obj.s > 1 ? obj.s * 0.62 : obj.s * 1.45;
      return { x: target.x, y: target.y, r: 36 };
    case 'flipped':
      obj.flip = -obj.flip;
      return { x: target.x, y: target.y, r: 34 };
    case 'text': {
      if (obj.kind !== 'sign') { obj.kind = 'sign'; }
      let n = String(2 + Math.floor(rng() * 8));
      if (n === obj.text) n = String((Number(n) % 9) + 1);
      obj.text = n;
      return { x: target.x, y: target.y, r: 36 };
    }
    default:
      return { x: target.x, y: target.y, r: 34 };
  }
}

// Pick spread-out targets: greedy max-min distance so finds never cluster.
function pickTargets(rng, objects, count) {
  const pool = shuffled(rng, objects.filter((o) => o.s >= 0.8));
  const picked = [];
  for (const cand of pool) {
    if (picked.length >= count) break;
    if (picked.every((p) => Math.hypot(p.x - cand.x, p.y - cand.y) > 96)) picked.push(cand);
  }
  for (const cand of pool) {
    if (picked.length >= count) break;
    if (!picked.includes(cand)) picked.push(cand);
  }
  return picked;
}

export function buildRound(scene, base, diffCount, seed) {
  const rng = makeRng(seed ^ 0x9e3779b9);
  const right = cloneObjects(base.objects);
  const targets = pickTargets(rng, base.objects, diffCount);
  const types = shuffled(rng, DIFF_TYPES.concat(DIFF_TYPES));
  const differences = targets.map((target, i) => {
    let type = types[i % types.length];
    if (type === 'flipped' && ['sun', 'star', 'gem', 'shell', 'mushroom'].includes(target.kind)) type = 'colour';
    if (type === 'text' && target.kind !== 'sign' && i % 2 === 1) type = 'resized';
    const spot = applyChange(right, target, type, rng, scene);
    return {
      id: i, type, label: DIFF_LABELS[type], targetId: target.id,
      x: spot.x, y: spot.y, r: spot.r, altX: spot.altX, altY: spot.altY,
      addedId: spot.addedId, found: false, foundAt: 0,
    };
  });
  return { right, differences };
}

// A click finds a difference when it lands near the changed spot on either
// panel (for "moved", near the old spot on the left or the new on the right).
export function differenceAt(differences, px, py, panel) {
  for (const d of differences) {
    if (d.found) continue;
    const spots = [{ x: d.x, y: d.y }];
    if (d.altX !== undefined) spots.push({ x: d.altX, y: d.altY });
    for (const s of spots) {
      if (Math.hypot(px - s.x, py - s.y) <= d.r) return d;
    }
    void panel;
  }
  return null;
}

export function wakeForDifference(base, right, diff) {
  // The hook: finding a difference wakes the object on BOTH panels.
  const leftObj = base.objects.find((o) => o.id === diff.targetId);
  if (leftObj) leftObj.awake = true;
  const rightObj = right.find((o) => o.id === diff.targetId);
  if (rightObj) rightObj.awake = true;
  if (diff.addedId !== undefined) {
    const added = right.find((o) => o.id === diff.addedId);
    if (added) added.awake = true;
  }
}
