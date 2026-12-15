// Panel rendering: draws one picture of the scene (left = original,
// right = changed copy), the found markers, hint pulse, mistake ripple
// and the magnifier lens. Panels are drawn to offscreen canvases so the
// magnifier can zoom real pixels.
import { PANEL_W, PANEL_H, drawBackdrop, drawObject } from './scenes.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const LEFT_X = 36;
export const RIGHT_X = VIEW_W - 36 - PANEL_W;
export const PANEL_Y = 126;

function makeCanvas(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}
const leftCanvas = makeCanvas(PANEL_W, PANEL_H);
const rightCanvas = makeCanvas(PANEL_W, PANEL_H);

export function renderPanel(which, scene, base, objects, t) {
  const c = which === 'left' ? leftCanvas : rightCanvas;
  const ctx = c.getContext('2d');
  drawBackdrop(ctx, scene, base.details, t);
  for (const obj of objects) {
    if (obj.hidden) continue;
    drawObject(ctx, obj, t);
  }
  return c;
}

export function drawMarker(ctx, x, y, r, t, fresh) {
  const grow = fresh ? 1 + Math.max(0, 0.6 - fresh) * 0.8 : 1;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r * grow, 0, Math.PI * 2);
  ctx.strokeStyle = '#06d6a0'; ctx.lineWidth = 5; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r * grow, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2; ctx.stroke();
  // check badge
  ctx.beginPath(); ctx.arc(x + r * 0.72, y - r * 0.72, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#06d6a0'; ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + r * 0.72 - 5, y - r * 0.72); ctx.lineTo(x + r * 0.72 - 1, y - r * 0.72 + 4); ctx.lineTo(x + r * 0.72 + 6, y - r * 0.72 - 4); ctx.stroke();
  ctx.restore();
  void t;
}

export function drawHintPulse(ctx, x, y, t) {
  const r = 30 + Math.sin(t * 6) * 7;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 4; ctx.setLineDash([8, 6]); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r + 12, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,214,10,0.4)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}

export function drawMistakeRipple(ctx, x, y, age) {
  const r = 10 + age * 46;
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - age * 1.6);
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = '#ef476f'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = '#ef476f'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 7, y - 7); ctx.lineTo(x + 7, y + 7); ctx.moveTo(x + 7, y - 7); ctx.lineTo(x - 7, y + 7); ctx.stroke();
  ctx.restore();
}

export function drawPanelFrame(ctx, x, label, isRight) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.roundRect(x - 6, PANEL_Y - 6, PANEL_W + 12, PANEL_H + 12, 14); ctx.fill();
  ctx.strokeStyle = isRight ? '#ffd166' : '#8ecae6'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x - 6, PANEL_Y - 6, PANEL_W + 12, PANEL_H + 12, 14); ctx.stroke();
  ctx.restore();
  void label;
}

export function drawPanelLabel(ctx, x, label, isRight) {
  ctx.save();
  ctx.fillStyle = isRight ? '#ffd166' : '#8ecae6';
  ctx.beginPath(); ctx.roundRect(x + 10, PANEL_Y + 8, 118, 26, 8); ctx.fill();
  ctx.fillStyle = '#14213d'; ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 69, PANEL_Y + 22);
  ctx.restore();
}

export function drawMagnifier(ctx, mouse, zoom) {
  const R = 92;
  const inLeft = mouse.x >= LEFT_X && mouse.x <= LEFT_X + PANEL_W && mouse.y >= PANEL_Y && mouse.y <= PANEL_Y + PANEL_H;
  const inRight = mouse.x >= RIGHT_X && mouse.x <= RIGHT_X + PANEL_W && mouse.y >= PANEL_Y && mouse.y <= PANEL_Y + PANEL_H;
  if (!inLeft && !inRight) return;
  const src = inLeft ? leftCanvas : rightCanvas;
  const sx = mouse.x - (inLeft ? LEFT_X : RIGHT_X);
  const sy = mouse.y - PANEL_Y;
  ctx.save();
  ctx.beginPath(); ctx.arc(mouse.x, mouse.y, R, 0, Math.PI * 2); ctx.clip();
  ctx.drawImage(src, sx - R / zoom, sy - R / zoom, (R * 2) / zoom, (R * 2) / zoom, mouse.x - R, mouse.y - R, R * 2, R * 2);
  ctx.restore();
  ctx.save();
  ctx.beginPath(); ctx.arc(mouse.x, mouse.y, R, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 5; ctx.stroke();
  ctx.beginPath(); ctx.arc(mouse.x, mouse.y, R, 0, Math.PI * 2);
  ctx.strokeStyle = '#14213d'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(mouse.x + R * 0.72, mouse.y + R * 0.72); ctx.lineTo(mouse.x + R * 0.72 + 34, mouse.y + R * 0.72 + 34);
  ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.stroke();
  ctx.fillStyle = '#14213d'; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`${zoom.toFixed(1)}x`, mouse.x, mouse.y - R - 10);
  ctx.restore();
}

export function panelPoint(mouse) {
  if (mouse.x >= LEFT_X && mouse.x <= LEFT_X + PANEL_W && mouse.y >= PANEL_Y && mouse.y <= PANEL_Y + PANEL_H) {
    return { panel: 'left', x: mouse.x - LEFT_X, y: mouse.y - PANEL_Y };
  }
  if (mouse.x >= RIGHT_X && mouse.x <= RIGHT_X + PANEL_W && mouse.y >= PANEL_Y && mouse.y <= PANEL_Y + PANEL_H) {
    return { panel: 'right', x: mouse.x - RIGHT_X, y: mouse.y - PANEL_Y };
  }
  return null;
}
