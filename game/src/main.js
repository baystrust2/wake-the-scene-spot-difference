// Wake the Scene — boot, game state, input and the main loop.
// Two near-identical pictures sit side by side; every difference the
// player finds wakes that part of the scene (it glows and animates),
// so the picture visibly comes alive as the hunt progresses.
import { SCENES, buildSceneObjects, diffCountForScene } from './scenes.js';
import { buildRound, differenceAt, wakeForDifference } from './differences.js';
import { VIEW_W, VIEW_H, LEFT_X, RIGHT_X, PANEL_Y, renderPanel, drawMarker, drawHintPulse, drawMistakeRipple, drawPanelFrame, drawPanelLabel, drawMagnifier, panelPoint } from './render.js';
import { drawTopBar, drawBottomBar, PLAY_BUTTONS, drawMap, mapSceneAt, mapModeAt, drawComplete, completeButtonAt, drawPaused, drawFloatingTexts } from './ui.js';
import { dailySeed, seedFromText } from './random.js';
import { recordSceneResult, seedDemoProgress } from './storage.js';
import { soundFind, soundMistake, soundHint, soundWake, soundComplete, soundClick, soundTick, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W; canvas.height = VIEW_H;
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot') || '';

const MODES = {
  classic: 'Classic', blitz: 'Timed Blitz', zen: 'Zen', daily: 'Daily Seed',
};

const state = {
  screen: 'map', mode: 'classic', modeLabel: MODES.classic,
  scene: SCENES[0], base: null, right: null, differences: [],
  score: 0, streak: 0, multiplier: 1, mistakes: 0, hintsUsed: 0,
  elapsed: 0, timeLeft: 90, paused: false, magnifier: false, zoom: 2.2,
  hintDiff: null, hintUntil: 0, ripples: [], floats: [], lastLabel: '',
  earnedStars: 0, starsNote: '', hoverScene: null, completeAt: 0,
  seed: 1, frozen: false, lastTickSecond: -1,
};
const mouse = { x: -100, y: -100, down: false };

function announce(text) { if (statusEl) statusEl.textContent = text; }

function startScene(sceneId, mode, seedOverride) {
  state.scene = SCENES.find((s) => s.id === sceneId) || SCENES[0];
  state.mode = mode || state.mode;
  state.modeLabel = MODES[state.mode];
  if (seedOverride !== undefined) state.seed = seedOverride;
  else if (state.mode === 'daily') state.seed = dailySeed(new Date()) ^ (sceneId * 7919);
  else state.seed = seedFromText(`wake-scene-${sceneId}-${state.mode}`);
  state.base = buildSceneObjects(state.scene, state.seed);
  const round = buildRound(state.scene, state.base, diffCountForScene(state.scene.id), state.seed);
  state.right = round.right;
  state.differences = round.differences;
  state.score = 0; state.streak = 0; state.multiplier = 1; state.mistakes = 0; state.hintsUsed = 0;
  state.elapsed = 0; state.timeLeft = 90; state.paused = false;
  state.hintDiff = null; state.ripples = []; state.floats = []; state.lastLabel = '';
  state.screen = 'play';
  announce(`${state.scene.name}: find ${state.differences.length} differences.`);
}

function starsForResult() {
  // 3 stars: fast and clean; 2: solid; 1: finished.
  const total = state.differences.length;
  const par = total * 22;
  if (state.mistakes <= 1 && state.hintsUsed === 0 && state.elapsed <= par) return 3;
  if (state.mistakes <= 4 && state.elapsed <= par * 1.8) return 2;
  return 1;
}

function finishScene() {
  state.earnedStars = starsForResult();
  const bonus = state.mode === 'blitz' ? Math.round(state.timeLeft) * 10 : Math.max(0, 600 - Math.round(state.elapsed) * 2);
  state.score += bonus;
  state.starsNote = `Completion bonus +${bonus} · ${state.earnedStars === 3 ? 'Flawless hunt!' : state.earnedStars === 2 ? 'Sharp eyes!' : 'Scene awake — replay for more stars.'}`;
  recordSceneResult(state.scene.id, state.earnedStars, state.score);
  state.completeAt = performance.now() / 1000;
  state.screen = 'complete';
  soundComplete();
  announce(`Scene awake! Score ${state.score}.`);
}

function findDifference(diff, atX, atY, t) {
  diff.found = true; diff.foundAt = t;
  wakeForDifference(state.base, state.right, diff);
  state.streak += 1;
  state.multiplier = Math.min(3, 1 + (state.streak - 1) * 0.25);
  const points = Math.round(100 * state.multiplier);
  state.score += points;
  if (state.mode === 'blitz') state.timeLeft += 5;
  state.lastLabel = diff.label;
  state.floats.push({ x: atX, y: atY, text: `+${points}`, color: '#06d6a0', age: 0 });
  state.floats.push({ x: atX, y: atY + 30, text: 'AWAKENED!', color: '#ffd60a', age: 0 });
  soundFind(state.streak); soundWake();
  const left = state.differences.filter((d) => !d.found).length;
  announce(`Found: ${diff.label}. ${left} left.`);
  if (left === 0) finishScene();
}

function registerMistake(x, y) {
  state.mistakes += 1; state.streak = 0; state.multiplier = 1;
  if (state.mode !== 'zen') state.score = Math.max(0, state.score - 25);
  if (state.mode === 'blitz') state.timeLeft = Math.max(0, state.timeLeft - 3);
  state.ripples.push({ x, y, age: 0 });
  state.floats.push({ x, y, text: state.mode === 'zen' ? 'not there' : '−25', color: '#ef476f', age: 0 });
  soundMistake();
  announce('No difference there.');
}

function useHint(t) {
  const unfound = state.differences.filter((d) => !d.found);
  if (unfound.length === 0 || state.screen !== 'play') return;
  state.hintDiff = unfound[Math.floor(Math.random() * unfound.length)];
  state.hintUntil = t + 2.2;
  state.hintsUsed += 1;
  state.score = Math.max(0, state.score - 150);
  soundHint();
  announce('Hint: look inside the dashed ring.');
}

function handlePlayClick(t) {
  const pp = panelPoint(mouse);
  if (pp) {
    const diff = differenceAt(state.differences, pp.x, pp.y, pp.panel);
    if (diff) findDifference(diff, mouse.x, mouse.y, t);
    else registerMistake(mouse.x, mouse.y);
    return;
  }
  for (const b of PLAY_BUTTONS) {
    if (mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h) {
      soundClick();
      if (b.id === 'hint') useHint(t);
      if (b.id === 'magnifier') state.magnifier = !state.magnifier;
      if (b.id === 'pause') state.paused = !state.paused;
      if (b.id === 'map') state.screen = 'map';
      return;
    }
  }
}

function toView(e) {
  const r = canvas.getBoundingClientRect();
  mouse.x = ((e.clientX - r.left) / r.width) * VIEW_W;
  mouse.y = ((e.clientY - r.top) / r.height) * VIEW_H;
}
canvas.addEventListener('pointermove', toView);
canvas.addEventListener('pointerdown', (e) => {
  toView(e); mouse.down = true;
  const t = performance.now() / 1000;
  if (state.screen === 'play' && !state.paused) handlePlayClick(t);
  else if (state.screen === 'map') {
    const mode = mapModeAt(mouse);
    if (mode) { state.mode = mode; state.modeLabel = MODES[mode]; soundClick(); return; }
    const sceneId = mapSceneAt(mouse);
    if (sceneId) { soundClick(); startScene(sceneId); }
  } else if (state.screen === 'complete') {
    const id = completeButtonAt(state, mouse);
    if (id === 'next') { soundClick(); startScene(state.scene.id % SCENES.length + 1); }
    if (id === 'replay') { soundClick(); startScene(state.scene.id); }
    if (id === 'map') { soundClick(); state.screen = 'map'; }
  }
});
canvas.addEventListener('pointerup', () => { mouse.down = false; });
canvas.addEventListener('wheel', (e) => {
  if (state.magnifier) { state.zoom = Math.max(1.4, Math.min(3.6, state.zoom - Math.sign(e.deltaY) * 0.2)); e.preventDefault(); }
}, { passive: false });

window.addEventListener('keydown', (e) => {
  const t = performance.now() / 1000;
  const k = e.key.toLowerCase();
  if (k === 'm') state.magnifier = !state.magnifier;
  if (k === 'h' && state.screen === 'play') useHint(t);
  if (k === 'p' && state.screen === 'play') state.paused = !state.paused;
  if (k === 'escape') state.screen = 'map';
  if (k === '0') setMuted(!isMuted());
  if (state.screen === 'map') {
    const modes = ['classic', 'blitz', 'zen', 'daily'];
    if (['1', '2', '3', '4'].includes(k)) { state.mode = modes[Number(k) - 1]; state.modeLabel = MODES[state.mode]; }
    if (k === 'enter') startScene(1);
  }
  if (state.screen === 'complete' && k === 'enter') startScene(state.scene.id % SCENES.length + 1);
  if (state.screen === 'play' && (k === 'arrowleft' || k === 'arrowright' || k === 'arrowup' || k === 'arrowdown')) {
    const step = 18;
    if (k === 'arrowleft') mouse.x -= step; if (k === 'arrowright') mouse.x += step;
    if (k === 'arrowup') mouse.y -= step; if (k === 'arrowdown') mouse.y += step;
    e.preventDefault();
  }
  if (state.screen === 'play' && k === ' ' && !state.paused) { handlePlayClick(t); e.preventDefault(); }
});

// Screenshot staging: ?shot=cover|map|blitz|complete renders a real,
// deterministic mid-game moment (the same code paths a player drives).
function stageShot(name) {
  seedDemoProgress();
  state.frozen = true;
  if (name === 'map') { state.screen = 'map'; state.mode = 'blitz'; state.modeLabel = MODES.blitz; state.hoverScene = 1; return; }
  if (name === 'blitz') {
    startScene(2, 'blitz', seedFromText('shot-blitz'));
    state.elapsed = 38; state.timeLeft = 47; state.score = 740; state.streak = 3; state.multiplier = 1.5; state.mistakes = 1;
    const t = 12.4;
    state.differences.slice(0, 3).forEach((d, i) => { d.found = true; d.foundAt = t - 2 + i * 0.4; wakeForDifference(state.base, state.right, d); });
    state.lastLabel = state.differences[2].label;
    state.magnifier = true;
    const target = state.differences[1];
    const tx = target.altX !== undefined ? target.altX : target.x;
    const ty = target.altY !== undefined ? target.altY : target.y;
    mouse.x = RIGHT_X + tx; mouse.y = PANEL_Y + ty;
    return;
  }
  if (name === 'complete') {
    startScene(1, 'classic', seedFromText('shot-cover'));
    const t = 12.4;
    state.differences.forEach((d) => { d.found = true; d.foundAt = t - 3; wakeForDifference(state.base, state.right, d); });
    state.elapsed = 96; state.score = 1280; state.streak = 7; state.multiplier = 2.5; state.mistakes = 1;
    state.earnedStars = 3; state.starsNote = 'Completion bonus +408 · Flawless hunt!';
    state.completeAt = t - 1.2; state.screen = 'complete';
    return;
  }
  // cover: Harbor Dawn mid-hunt, four differences found and glowing.
  startScene(1, 'classic', seedFromText('shot-cover'));
  state.elapsed = 83; state.score = 620; state.streak = 4; state.multiplier = 1.75; state.mistakes = 1;
  const t = 12.4;
  state.differences.slice(0, 4).forEach((d, i) => { d.found = true; d.foundAt = t - 2.4 + i * 0.5; wakeForDifference(state.base, state.right, d); });
  state.lastLabel = state.differences[3].label;
  const fresh = state.differences[3];
  const fx = Math.max(120, Math.min(1160, RIGHT_X + (fresh.altX !== undefined ? fresh.altX : fresh.x)));
  const fy = PANEL_Y + (fresh.altY !== undefined ? fresh.altY : fresh.y);
  state.floats.push({ x: fx, y: fy - 34, text: '+175', color: '#06d6a0', age: 0.25 });
  state.floats.push({ x: fx, y: fy - 8, text: 'AWAKENED!', color: '#ffd60a', age: 0.25 });
  state.hintDiff = state.differences[5]; state.hintUntil = t + 5;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = state.frozen ? 12.4 : now / 1000;
  ctx.fillStyle = '#0d1020'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  if (state.screen === 'map') {
    state.hoverScene = state.frozen ? state.hoverScene : mapSceneAt(mouse);
    drawMap(ctx, state);
  } else {
    if (!state.frozen && state.screen === 'play' && !state.paused) {
      state.elapsed += dt;
      if (state.mode === 'blitz') {
        state.timeLeft -= dt;
        const sec = Math.ceil(state.timeLeft);
        if (sec <= 5 && sec !== state.lastTickSecond && sec > 0) { state.lastTickSecond = sec; soundTick(); }
        if (state.timeLeft <= 0) {
          state.timeLeft = 0;
          state.earnedStars = 0;
          state.starsNote = 'Time ran out — the scene is still sleepy. Try again!';
          state.completeAt = t; state.screen = 'complete';
          announce('Time up.');
        }
      }
    }
    if (!state.frozen) {
      for (const r of state.ripples) r.age += dt;
      state.ripples = state.ripples.filter((r) => r.age < 0.7);
      for (const f of state.floats) f.age += dt;
      state.floats = state.floats.filter((f) => f.age < 1.2);
    }
    drawTopBar(ctx, state);
    const leftImg = renderPanel('left', state.scene, state.base, state.base.objects, t);
    const rightImg = renderPanel('right', state.scene, state.base, state.right, t);
    drawPanelFrame(ctx, LEFT_X, 'ORIGINAL', false);
    drawPanelFrame(ctx, RIGHT_X, 'CHANGED', true);
    ctx.drawImage(leftImg, LEFT_X, PANEL_Y);
    ctx.drawImage(rightImg, RIGHT_X, PANEL_Y);
    drawPanelLabel(ctx, LEFT_X, 'ORIGINAL', false);
    drawPanelLabel(ctx, RIGHT_X, 'CHANGED', true);
    for (const d of state.differences) {
      if (!d.found) continue;
      const fresh = Math.max(0, 0.6 - (t - d.foundAt));
      drawMarker(ctx, LEFT_X + d.x, PANEL_Y + d.y, d.r, t, fresh);
      const rx = d.altX !== undefined ? d.altX : d.x;
      const ry = d.altY !== undefined ? d.altY : d.y;
      drawMarker(ctx, RIGHT_X + rx, PANEL_Y + ry, d.r, t, fresh);
    }
    if (state.hintDiff && t < state.hintUntil && !state.hintDiff.found) {
      drawHintPulse(ctx, LEFT_X + state.hintDiff.x, PANEL_Y + state.hintDiff.y, t);
      drawHintPulse(ctx, RIGHT_X + state.hintDiff.x, PANEL_Y + state.hintDiff.y, t);
    }
    for (const r of state.ripples) drawMistakeRipple(ctx, r.x, r.y, r.age);
    drawFloatingTexts(ctx, state.floats);
    drawBottomBar(ctx, state, PLAY_BUTTONS);
    if (state.magnifier && state.screen === 'play') drawMagnifier(ctx, mouse, state.zoom);
    if (state.paused) drawPaused(ctx);
    if (state.screen === 'complete') drawComplete(ctx, state, state.frozen ? 1.4 : t - state.completeAt);
  }
  requestAnimationFrame(frame);
}

if (SHOT) stageShot(SHOT);
else startScene(1, 'classic');
requestAnimationFrame(frame);

// Test hooks for the headless playtest (harmless in normal play).
window.__wake = { state, startScene, mouse, findDifference, useHint };
