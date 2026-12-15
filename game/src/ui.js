// HUD and screens: the top bar (scene, timer, score, streak, the big
// "N LEFT" counter), the wake progress bar, buttons, the scene-select
// map with stars, and the completion celebration.
import { VIEW_W, VIEW_H, LEFT_X, RIGHT_X, PANEL_Y } from './render.js';
import { PANEL_W, PANEL_H, SCENES, diffCountForScene } from './scenes.js';
import { sceneStars, totalStars } from './storage.js';

export function formatTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function pill(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
}

export function drawTopBar(ctx, state) {
  ctx.save();
  ctx.fillStyle = '#171c38'; ctx.fillRect(0, 0, VIEW_W, 104);
  ctx.fillStyle = '#ffd60a'; ctx.fillRect(0, 104, VIEW_W, 3);
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 25px system-ui, sans-serif';
  ctx.fillText('WAKE THE SCENE', 30, 28);
  ctx.font = '600 15px system-ui, sans-serif'; ctx.fillStyle = '#a8b2e0';
  ctx.fillText(`${state.scene.name} · ${state.modeLabel}`, 30, 56);
  // wake progress
  const found = state.differences.filter((d) => d.found).length;
  const total = state.differences.length;
  ctx.fillStyle = '#a8b2e0'; ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText(`SCENE WAKING ${found}/${total}`, 30, 82);
  ctx.fillStyle = '#2b335c'; ctx.beginPath(); ctx.roundRect(168, 74, 222, 14, 7); ctx.fill();
  ctx.fillStyle = '#06d6a0'; ctx.beginPath(); ctx.roundRect(168, 74, Math.max(14, 222 * (found / total)), 14, 7); ctx.fill();

  // timer
  const lowTime = state.mode === 'blitz' && state.timeLeft <= 10;
  pill(ctx, 430, 18, 150, 44, lowTime ? '#7a1f3d' : '#232a52');
  ctx.fillStyle = lowTime ? '#ff8fa3' : '#ffffff'; ctx.textAlign = 'center';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(state.mode === 'zen' ? 'ZEN' : formatTime(state.mode === 'blitz' ? state.timeLeft : state.elapsed), 505, 41);
  ctx.font = '600 11px system-ui, sans-serif'; ctx.fillStyle = '#a8b2e0';
  ctx.fillText(state.mode === 'blitz' ? 'TIME LEFT · +5s per find' : 'TIME', 505, 78);

  // score + streak
  pill(ctx, 596, 18, 170, 44, '#232a52');
  ctx.fillStyle = '#ffd60a'; ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(String(state.score), 681, 41);
  ctx.font = '600 11px system-ui, sans-serif'; ctx.fillStyle = '#a8b2e0'; ctx.fillText('SCORE', 681, 78);
  pill(ctx, 782, 18, 170, 44, state.streak >= 3 ? '#7a4a12' : '#232a52');
  ctx.fillStyle = '#ffb703'; ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(state.streak > 1 ? `STREAK x${state.multiplier.toFixed(2).replace(/0$/, '')}` : 'STREAK —', 867, 41);
  ctx.font = '600 11px system-ui, sans-serif'; ctx.fillStyle = '#a8b2e0'; ctx.fillText(`${state.streak} FINDS IN A ROW`, 867, 78);

  // the big counter
  const left = total - found;
  pill(ctx, 970, 12, 280, 58, '#06d6a0');
  ctx.fillStyle = '#073b2e'; ctx.font = '900 38px system-ui, sans-serif';
  ctx.fillText(`${left} LEFT`, 1110, 42);
  ctx.font = '600 12px system-ui, sans-serif'; ctx.fillStyle = '#a8b2e0';
  ctx.fillText(`of ${total} differences · ${state.mistakes} mistakes`, 1110, 84);
  ctx.restore();
}

export function drawBottomBar(ctx, state, buttons) {
  ctx.save();
  const y = PANEL_Y + PANEL_H + 22;
  ctx.fillStyle = '#171c38'; ctx.fillRect(0, y - 10, VIEW_W, VIEW_H - y + 10);
  // found pips
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#a8b2e0'; ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('FOUND', 36, y + 16);
  state.differences.forEach((d, i) => {
    const x = 96 + i * 30;
    ctx.beginPath(); ctx.arc(x, y + 16, 11, 0, Math.PI * 2);
    ctx.fillStyle = d.found ? '#06d6a0' : '#2b335c'; ctx.fill();
    ctx.strokeStyle = '#4a548c'; ctx.lineWidth = 2; ctx.stroke();
    if (d.found) {
      ctx.strokeStyle = '#073b2e'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - 4.6, y + 16); ctx.lineTo(x - 1, y + 20); ctx.lineTo(x + 5, y + 11); ctx.stroke();
    }
  });
  ctx.fillStyle = '#a8b2e0'; ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText(state.lastLabel ? `Last find: ${state.lastLabel}` : 'Click a difference on either picture — every find wakes the scene!', 36, y + 48);
  // buttons
  for (const b of buttons) {
    const active = (b.id === 'magnifier' && state.magnifier) || (b.id === 'pause' && state.paused);
    ctx.fillStyle = active ? '#ffd60a' : '#232a52';
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = '#4a548c'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = active ? '#14213d' : '#ffffff';
    ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  }
  ctx.restore();
}

export const PLAY_BUTTONS = [
  { id: 'hint', label: 'Hint −150 (H)', x: 700, y: 618, w: 150, h: 42 },
  { id: 'magnifier', label: 'Magnifier (M)', x: 862, y: 618, w: 160, h: 42 },
  { id: 'pause', label: 'Pause (P)', x: 1034, y: 618, w: 110, h: 42 },
  { id: 'map', label: 'Map (Esc)', x: 1156, y: 618, w: 104, h: 42 },
];

export function drawMap(ctx, state) {
  ctx.save();
  ctx.fillStyle = '#10142e'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd60a'; ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillText('WAKE THE SCENE', VIEW_W / 2, 52);
  ctx.fillStyle = '#ffffff'; ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText('Every difference you find wakes the scene — 24 scenes · 224 differences · 7 kinds of change · 4 modes', VIEW_W / 2, 88);
  ctx.fillStyle = '#a8b2e0'; ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText(`★ ${totalStars()} / 72 stars   ·   Mode: ${state.modeLabel}  (keys 1–4 switch mode, click a scene to play)`, VIEW_W / 2, 116);
  const cols = 6; const cw = 196; const ch = 112; const x0 = (VIEW_W - cols * cw) / 2; const y0 = 140;
  SCENES.forEach((scene, i) => {
    const x = x0 + (i % cols) * cw + 6; const y = y0 + Math.floor(i / cols) * ch + 6;
    const w = cw - 12; const h = ch - 12;
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, scene.sky[0]); grad.addColorStop(1, scene.sky[1]);
    ctx.fillStyle = grad; ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
    ctx.strokeStyle = state.hoverScene === scene.id ? '#ffd60a' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = state.hoverScene === scene.id ? 4 : 2; ctx.stroke();
    ctx.fillStyle = 'rgba(10,12,30,0.55)'; ctx.beginPath(); ctx.roundRect(x, y + h - 44, w, 44, 12); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`${scene.id}. ${scene.name}`, x + 10, y + h - 30);
    ctx.font = '600 12px system-ui, sans-serif'; ctx.fillStyle = '#ffd60a';
    const stars = sceneStars(scene.id);
    ctx.fillText(`${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}  ${diffCountForScene(scene.id)} differences`, x + 10, y + h - 13);
    ctx.textAlign = 'center';
  });
  // mode buttons
  const modes = [['classic', '1 Classic'], ['blitz', '2 Timed Blitz'], ['zen', '3 Zen'], ['daily', '4 Daily Seed']];
  modes.forEach(([id, label], i) => {
    const x = 290 + i * 180; const y = 616;
    ctx.fillStyle = state.mode === id ? '#ffd60a' : '#232a52';
    ctx.beginPath(); ctx.roundRect(x, y, 164, 44, 10); ctx.fill();
    ctx.fillStyle = state.mode === id ? '#14213d' : '#ffffff';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(label, x + 82, y + 23);
  });
  ctx.restore();
}

export function mapSceneAt(mouse) {
  const cols = 6; const cw = 196; const ch = 112; const x0 = (VIEW_W - cols * cw) / 2; const y0 = 140;
  for (let i = 0; i < SCENES.length; i++) {
    const x = x0 + (i % cols) * cw + 6; const y = y0 + Math.floor(i / cols) * ch + 6;
    if (mouse.x >= x && mouse.x <= x + cw - 12 && mouse.y >= y && mouse.y <= y + ch - 12) return SCENES[i].id;
  }
  return null;
}
export function mapModeAt(mouse) {
  const modes = ['classic', 'blitz', 'zen', 'daily'];
  for (let i = 0; i < 4; i++) {
    const x = 290 + i * 180;
    if (mouse.x >= x && mouse.x <= x + 164 && mouse.y >= 616 && mouse.y <= 660) return modes[i];
  }
  return null;
}

export function drawComplete(ctx, state, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,10,26,0.72)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 560; const h = 380; const x = (VIEW_W - w) / 2; const y = (VIEW_H - h) / 2;
  ctx.fillStyle = '#171c38'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = '#06d6a0'; ctx.lineWidth = 4; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#06d6a0'; ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText('SCENE AWAKE!', VIEW_W / 2, y + 56);
  ctx.fillStyle = '#ffffff'; ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText(`${state.scene.name} — all ${state.differences.length} differences found`, VIEW_W / 2, y + 94);
  // stars
  for (let i = 0; i < 3; i++) {
    const sx = VIEW_W / 2 + (i - 1) * 74; const sy = y + 148;
    const pop = 1 + Math.max(0, 0.5 - Math.abs(t - i * 0.25)) * 0.4;
    ctx.save(); ctx.translate(sx, sy); ctx.scale(pop, pop);
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const rad = k % 2 === 0 ? 26 : 12; const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const px = Math.cos(a) * rad; const py = Math.sin(a) * rad;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = i < state.earnedStars ? '#ffd60a' : '#2b335c'; ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#ffffff'; ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText(`Score ${state.score}   ·   Time ${formatTime(state.elapsed)}   ·   Mistakes ${state.mistakes}`, VIEW_W / 2, y + 212);
  ctx.fillStyle = '#a8b2e0'; ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText(state.starsNote, VIEW_W / 2, y + 242);
  // buttons
  const btns = [['next', 'Next Scene ▸'], ['replay', 'Replay'], ['map', 'Scene Map']];
  btns.forEach(([id, label], i) => {
    const bx = VIEW_W / 2 - 252 + i * 172; const by = y + 282;
    ctx.fillStyle = id === 'next' ? '#06d6a0' : '#232a52';
    ctx.beginPath(); ctx.roundRect(bx, by, 156, 48, 12); ctx.fill();
    ctx.fillStyle = id === 'next' ? '#073b2e' : '#ffffff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(label, bx + 78, by + 25);
  });
  ctx.restore();
}

export function completeButtonAt(state, mouse) {
  const w = 560; const h = 380; const y = (VIEW_H - h) / 2;
  const ids = ['next', 'replay', 'map'];
  for (let i = 0; i < 3; i++) {
    const bx = VIEW_W / 2 - 252 + i * 172; const by = y + 282;
    if (mouse.x >= bx && mouse.x <= bx + 156 && mouse.y >= by && mouse.y <= by + 48) return ids[i];
  }
  void state; void w;
  return null;
}

export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,10,26,0.66)'; ctx.fillRect(LEFT_X - 8, PANEL_Y - 20, (RIGHT_X + PANEL_W) - LEFT_X + 16, PANEL_H + 30);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 40px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('PAUSED — press P to resume', VIEW_W / 2, PANEL_Y + PANEL_H / 2);
  ctx.restore();
}

export function drawFloatingTexts(ctx, floats) {
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const f of floats) {
    ctx.globalAlpha = Math.max(0, 1 - f.age * 0.9);
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - f.age * 44);
  }
  ctx.restore();
}
