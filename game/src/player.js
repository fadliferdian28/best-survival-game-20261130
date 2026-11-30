// The castaway: movement, gathering, eating, health and hunger.
import { clampToLand } from './world.js';

export const PLAYER_SPEED = 165;

export function newPlayer() {
  return {
    x: 640,
    y: 400,
    facing: 1, // 1 = right, -1 = left
    moving: false,
    walkPhase: 0,
    health: 100,
    hunger: 100,
    inv: { wood: 0, stone: 0, berry: 0 },
    torch: false,
    spear: false,
    swing: 0, // seconds left of the swing animation
    swingCooldown: 0,
    gather: null, // { kind, target, progress } while chopping/mining/picking
    hurtFlash: 0,
  };
}

export function updatePlayer(p, input, world, dt, game) {
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(mx, my) || 1;
  p.moving = mx !== 0 || my !== 0;
  if (p.moving) {
    p.x += (mx / len) * PLAYER_SPEED * dt;
    p.y += (my / len) * PLAYER_SPEED * dt;
    if (mx !== 0) p.facing = mx > 0 ? 1 : -1;
    p.walkPhase += dt * 9;
    const clamped = clampToLand(p.x, p.y, 18);
    p.x = clamped.x;
    p.y = clamped.y;
  }

  // Hunger drains; starving drains health.
  p.hunger = Math.max(0, p.hunger - dt * (100 / 260));
  if (p.hunger <= 0) p.health = Math.max(0, p.health - dt * 3);
  if (p.hurtFlash > 0) p.hurtFlash -= dt;
  if (p.swing > 0) p.swing -= dt;
  if (p.swingCooldown > 0) p.swingCooldown -= dt;

  updateGather(p, input, world, dt, game);
}

function nearestResource(p, world) {
  const all = [
    ...world.trees.map((t) => ({ kind: 'wood', node: t, x: t.x, y: t.y })),
    ...world.rocks.map((r) => ({ kind: 'stone', node: r, x: r.x, y: r.y })),
    ...world.bushes.map((b) => ({ kind: 'berry', node: b, x: b.x, y: b.y })),
  ];
  let best = null;
  let bestD = 52;
  for (const r of all) {
    if (r.node.hits <= 0) continue;
    const d = Math.hypot(r.x - p.x, r.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = r;
    }
  }
  return best;
}

function updateGather(p, input, world, dt, game) {
  const near = nearestResource(p, world);
  if (input.gather && near && !p.gather) {
    p.gather = { kind: near.kind, target: near.node, progress: 0 };
    game.toast(near.kind === 'wood' ? 'Chopping…' : near.kind === 'stone' ? 'Mining…' : 'Picking berries…', 0.7);
  }
  if (!p.gather) return;
  const g = p.gather;
  const stillNear = Math.hypot(g.target.x - p.x, g.target.y - p.y) < 58 && g.target.hits > 0;
  if (!input.gather || !stillNear) {
    p.gather = null;
    return;
  }
  g.progress += dt / 0.65;
  if (g.progress >= 1) {
    g.target.hits -= 1;
    p.inv[g.kind] += 1;
    game.addFloat(g.target.x, g.target.y - 24, `+1 ${g.kind === 'wood' ? 'Wood' : g.kind === 'stone' ? 'Stone' : 'Berry'}`);
    game.sfx('gather');
    p.gather = null;
  }
}

export function eatBerry(p, game) {
  if (p.inv.berry <= 0) {
    game.toast('No berries — pick some from a bush (E)', 1.6);
    return;
  }
  p.inv.berry -= 1;
  p.hunger = Math.min(100, p.hunger + 30);
  game.toast('Ate a berry (+30 food)', 1.4);
  game.sfx('eat');
}
