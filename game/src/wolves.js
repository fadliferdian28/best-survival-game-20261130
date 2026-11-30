// Wolves: the night threat. They stalk the player, circle a lit campfire's glow,
// keep their distance from a lit torch, and bite when they get close.
// A swing of the spear (or a torch thrust) drives one off for good.
import { clampToLand } from './world.js';

export function newWolves() {
  return { list: [], spawnClock: 0, scared: 0, slain: 0 };
}

function spawnPoint(rng) {
  const a = rng() * Math.PI * 2;
  return {
    x: 640 + Math.cos(a) * 500,
    y: 390 + Math.sin(a) * 235,
  };
}

export function updateWolves(wolves, game, dt) {
  const p = game.player;
  const info = game.cycle;
  const rng = game.rng;

  // Spawn a few at nightfall, more on later days.
  if (info.isNight) {
    const want = Math.min(2 + game.day - 1, 5);
    wolves.spawnClock -= dt;
    if (wolves.list.length < want && wolves.spawnClock <= 0) {
      wolves.spawnClock = 4;
      const s = spawnPoint(rng);
      const c = clampToLand(s.x, s.y, 20);
      wolves.list.push({
        x: c.x,
        y: c.y,
        speed: 62 + rng() * 18,
        biteCooldown: 0,
        phase: rng() * Math.PI * 2,
        state: 'stalk',
      });
      game.toast('Something moves in the dark…', 2);
    }
  } else if (wolves.list.length > 0 && game.day > 1) {
    // Dawn: the pack melts back into the trees.
    wolves.list = [];
  }

  const fire = game.structures.campfire;
  const fireLit = fire && fire.lit;
  for (const w of wolves.list) {
    if (w.biteCooldown > 0) w.biteCooldown -= dt;
    const dPlayer = Math.hypot(p.x - w.x, p.y - w.y);
    const dFire = fireLit ? Math.hypot(fire.x - w.x, fire.y - w.y) : Infinity;

    // Firelight and torchlight hold them at bay.
    let keepOut = 0;
    if (fireLit && dFire < 170) keepOut = 170;
    if (p.torch && dPlayer < 130) keepOut = Math.max(keepOut, 130);

    let tx = p.x;
    let ty = p.y;
    let speed = w.speed;
    if (keepOut > 0) {
      // Circle the edge of the light, snarling: hold the radius but drift
      // tangentially, so the pack paces around the glow instead of parking
      // at the nearest point of its edge.
      const lx = fireLit && dFire < 170 ? fire.x : p.x;
      const ly = fireLit && dFire < 170 ? fire.y : p.y;
      const radius = (fireLit && dFire < 170 ? 170 : 130) + 12;
      const away = Math.atan2(w.y - ly, w.x - lx);
      const orbit = away + 0.45; // lead the wolf around the circle
      tx = lx + Math.cos(orbit) * radius;
      ty = ly + Math.sin(orbit) * radius;
      speed = w.speed * 0.55;
      w.state = 'circle';
    } else {
      w.state = 'stalk';
    }

    const dx = tx - w.x;
    const dy = ty - w.y;
    const d = Math.hypot(dx, dy) || 1;
    w.x += (dx / d) * speed * dt;
    w.y += (dy / d) * speed * dt;
    const c = clampToLand(w.x, w.y, 14);
    w.x = c.x;
    w.y = c.y;
    w.phase += dt * 6;

    if (dPlayer < 30 && w.biteCooldown <= 0 && keepOut === 0) {
      w.biteCooldown = 1.1;
      p.health = Math.max(0, p.health - 9);
      p.hurtFlash = 0.35;
      game.addFloat(p.x, p.y - 34, '-9 HP');
      game.toast('A wolf bit you! Keep it in the firelight.', 1.8);
      game.sfx('hurt');
    }
  }
}

// The player's swing: drive off (or slay) wolves in reach.
export function swingAtWolves(wolves, game) {
  const p = game.player;
  let hit = false;
  for (const w of [...wolves.list]) {
    if (Math.hypot(w.x - p.x, w.y - p.y) < 78) {
      hit = true;
      if (p.spear) {
        wolves.list.splice(wolves.list.indexOf(w), 1);
        wolves.slain += 1;
        game.addFloat(w.x, w.y - 20, 'Wolf driven off!');
      } else {
        // Bare-handed shove: the wolf backs off to the tree line.
        const a = Math.atan2(w.y - p.y, w.x - p.x);
        w.x = 640 + Math.cos(a) * 480;
        w.y = 390 + Math.sin(a) * 225;
        wolves.scared += 1;
        game.addFloat(w.x, w.y - 20, 'Scared off!');
      }
    }
  }
  if (hit) game.sfx('swing');
  return hit;
}

export function makeScoutWolf(x, y) {
  return { x, y, speed: 0, biteCooldown: 0, phase: 0, state: 'stalk' };
}
