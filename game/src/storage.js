// Progress persistence: stars and best scores per scene, kept in
// localStorage when the browser allows it, in memory otherwise.
const KEY = 'wake-the-scene-v1';
let memory = null;
export function loadProgress() {
  if (memory) return memory;
  try {
    const raw = localStorage.getItem(KEY);
    memory = raw ? JSON.parse(raw) : {};
  } catch { memory = {}; }
  if (!memory.scenes) memory.scenes = {};
  return memory;
}
export function saveProgress() {
  try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* private mode: keep memory copy */ }
}
export function recordSceneResult(sceneId, stars, score) {
  const p = loadProgress();
  const prev = p.scenes[sceneId] || { stars: 0, best: 0, plays: 0 };
  prev.stars = Math.max(prev.stars, stars);
  prev.best = Math.max(prev.best, score);
  prev.plays += 1;
  p.scenes[sceneId] = prev;
  saveProgress();
  return prev;
}
export function sceneStars(sceneId) {
  const p = loadProgress();
  return (p.scenes[sceneId] && p.scenes[sceneId].stars) || 0;
}
export function totalStars() {
  const p = loadProgress();
  return Object.values(p.scenes).reduce((n, s) => n + (s.stars || 0), 0);
}
export function seedDemoProgress() {
  // Screenshot staging only: a believable mid-campaign map.
  const p = loadProgress();
  const demo = { 1: 3, 2: 3, 3: 2, 4: 3, 5: 2, 6: 1, 7: 2, 8: 0, 9: 1 };
  for (const [id, stars] of Object.entries(demo)) {
    p.scenes[id] = { stars, best: 900 + Number(id) * 137, plays: 2 };
  }
}
