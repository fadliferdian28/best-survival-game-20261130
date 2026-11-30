// The island: land mass, trees, rocks, berry bushes, flowers and pebbles.
// Everything is placed once from a seeded RNG so the world is stable per seed.
import { makeRng, pickIn, pickInt } from './random.js';

export const ISLAND = { cx: 640, cy: 390, rx: 520, ry: 250 };

export function onLand(x, y, margin) {
  const dx = (x - ISLAND.cx) / (ISLAND.rx - (margin || 0));
  const dy = (y - ISLAND.cy) / (ISLAND.ry - (margin || 0));
  return dx * dx + dy * dy <= 1;
}

export function clampToLand(x, y, margin) {
  if (onLand(x, y, margin)) return { x, y };
  const dx = (x - ISLAND.cx) / ISLAND.rx;
  const dy = (y - ISLAND.cy) / ISLAND.ry;
  const len = Math.hypot(dx, dy) || 1;
  const m = margin || 0;
  return {
    x: ISLAND.cx + (dx / len) * (ISLAND.rx - m),
    y: ISLAND.cy + (dy / len) * (ISLAND.ry - m),
  };
}

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const world = { trees: [], rocks: [], bushes: [], flowers: [], pebbles: [] };

  function scatter(count, minR, maxR) {
    const pts = [];
    let guard = 0;
    while (pts.length < count && guard < 400) {
      guard++;
      const a = rng() * Math.PI * 2;
      const r = Math.sqrt(rng());
      const x = ISLAND.cx + Math.cos(a) * ISLAND.rx * 0.92 * r;
      const y = ISLAND.cy + Math.sin(a) * ISLAND.ry * 0.9 * r;
      if (!onLand(x, y, 26)) continue;
      if (Math.hypot(x - 640, y - 400) < 70) continue; // keep the landing clearing open
      if (pts.some((p) => Math.hypot(p.x - x, p.y - y) < minR)) continue;
      pts.push({ x, y });
    }
    return pts;
  }

  for (const p of scatter(14, 62, 0)) {
    world.trees.push({ ...p, hits: 3, maxHits: 3, sway: rng() * Math.PI * 2, kind: pickInt(rng, 0, 1) });
  }
  for (const p of scatter(8, 58, 0)) {
    world.rocks.push({ ...p, hits: 3, maxHits: 3, size: pickIn(rng, 16, 26) });
  }
  for (const p of scatter(7, 58, 0)) {
    world.bushes.push({ ...p, hits: 3, maxHits: 3, berries: 3 });
  }
  for (const p of scatter(26, 18, 0)) {
    world.flowers.push({ ...p, color: ['#ff7fa5', '#ffd166', '#c084fc', '#ffffff'][pickInt(rng, 0, 3)] });
  }
  for (const p of scatter(20, 16, 0)) {
    world.pebbles.push({ ...p, r: pickIn(rng, 2, 4) });
  }
  return world;
}

// A resource is regrown at dawn after being harvested out.
export function regrowAtDawn(world) {
  for (const t of world.trees) t.hits = t.maxHits;
  for (const r of world.rocks) r.hits = r.maxHits;
  for (const b of world.bushes) {
    b.hits = b.maxHits;
    b.berries = 3;
  }
}
