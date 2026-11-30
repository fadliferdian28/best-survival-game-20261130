// Ember Isle — entry point. Owns the game loop, the game state object the other
// modules share, and the deterministic ?shot= staging used for screenshots.
import { buildWorld, regrowAtDawn } from './world.js';
import { newPlayer, updatePlayer, eatBerry } from './player.js';
import { newWolves, updateWolves, swingAtWolves, makeScoutWolf } from './wolves.js';
import { craft } from './crafting.js';
import { cycleInfo } from './daynight.js';
import { drawGame } from './render.js';
import { newInput, bindInput } from './input.js';
import { newSfx, ensureAudio, playSfx } from './audio.js';
import { makeRng } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1);
const shot = params.get('shot') || '';

const game = {
  mode: 'title', // title | play | over
  seed,
  rng: makeRng(seed),
  world: buildWorld(seed),
  player: newPlayer(),
  wolves: newWolves(),
  structures: { campfire: null, shelter: null },
  floats: [],
  toastText: '',
  toastLife: 0,
  built: 0,
  clock: 0,
  cycle: cycleInfo(0),
  day: 1,
  moveTarget: null,
  animT: 0,
  sfxState: newSfx(),
  input: newInput(),

  get dayCount() {
    return this.cycle.day;
  },
  toast(text, seconds) {
    this.toastText = text;
    this.toastLife = seconds || 2;
  },
  addFloat(x, y, text) {
    this.floats.push({ x, y, text, life: 1.4, maxLife: 1.4 });
  },
  sfx(name) {
    ensureAudio(this.sfxState);
    playSfx(this.sfxState, name);
  },
  onCraftKey(index) {
    if (this.mode !== 'play') return;
    craft(this, index);
  },
  onEatKey() {
    if (this.mode !== 'play') return;
    eatBerry(this.player, this);
  },
  onSwingKey() {
    if (this.mode !== 'play') return;
    const p = this.player;
    if (p.swingCooldown > 0) return;
    p.swing = 0.28;
    p.swingCooldown = 0.45;
    swingAtWolves(this.wolves, this);
  },
  start() {
    this.mode = 'play';
    ensureAudio(this.sfxState);
    this.toast('Gather wood, stone and berries — build a campfire before dark', 3);
  },
  restart() {
    const fresh = newPlayer();
    this.player = fresh;
    this.wolves = newWolves();
    this.structures = { campfire: null, shelter: null };
    this.floats = [];
    this.built = 0;
    this.clock = 0;
    this.cycle = cycleInfo(0);
    this.day = 1;
    this.world = buildWorld(this.seed);
    this.mode = 'play';
    this.toast('A new day on Ember Isle — gather before dark', 3);
  },
};

bindInput(game.input, canvas, game);

function applyClickToMove() {
  const input = game.input;
  if (!input.mouse.clicked) return;
  input.mouse.clicked = false;
  if (game.mode !== 'play') return;
  const d = Math.hypot(input.mouse.x - game.player.x, input.mouse.y - game.player.y);
  if (d > 24) game.moveTarget = { x: input.mouse.x, y: input.mouse.y };
}

function steerToTarget(dt) {
  const t = game.moveTarget;
  if (!t) return;
  const p = game.player;
  const dx = t.x - p.x;
  const dy = t.y - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 14) {
    game.moveTarget = null;
    return;
  }
  const input = game.input;
  const keysDown = input.up || input.down || input.left || input.right;
  if (keysDown) {
    game.moveTarget = null;
    return;
  }
  input.left = dx < -8;
  input.right = dx > 8;
  input.up = dy < -8;
  input.down = dy > 8;
  void dt;
}

function update(dt) {
  game.animT += dt;
  if (game.toastLife > 0) game.toastLife -= dt;
  for (const f of game.floats) {
    f.life -= dt;
    f.y -= 26 * dt;
  }
  game.floats = game.floats.filter((f) => f.life > 0);
  if (game.mode !== 'play') return;

  game.clock += dt;
  const prevDay = game.day;
  game.cycle = cycleInfo(game.clock);
  game.day = game.cycle.day;
  if (game.day !== prevDay) {
    regrowAtDawn(game.world);
    game.toast(`Day ${game.day} — the island regrows. The nights grow longer.`, 2.5);
  }
  applyClickToMove();
  steerToTarget(dt);
  updatePlayer(game.player, game.input, game.world, dt, game);
  updateWolves(game.wolves, game, dt);

  // Resting near your shelter slowly restores health.
  const sh = game.structures.shelter;
  if (sh && Math.hypot(game.player.x - sh.x, game.player.y - sh.y) < 90) {
    game.player.health = Math.min(100, game.player.health + dt * 0.2);
  }
  if (game.player.health <= 0) {
    game.mode = 'over';
    game.toast('', 0);
  }
}

// ---- Deterministic staging for screenshots (?shot=start|play|night|build) ----
function stageShot(name) {
  const p = game.player;
  const w = game.world;
  const firstTree = w.trees[0];
  const firstBush = w.bushes[0];
  game.mode = 'play';
  if (name === 'start') {
    game.clock = 18;
    p.x = 640;
    p.y = 400;
    p.inv = { wood: 2, stone: 1, berry: 1 };
    game.wolves.list = [makeScoutWolf(1060, 300)];
    game.toast('Gather wood, stone and berries — build a campfire before dark', 3);
  } else if (name === 'play') {
    game.clock = 42;
    p.x = firstTree.x + 40;
    p.y = firstTree.y + 18;
    p.inv = { wood: 4, stone: 2, berry: 3 };
    p.gather = { kind: 'wood', target: firstTree, progress: 0.55 };
    game.addFloat(firstTree.x, firstTree.y - 30, '+1 Wood');
    game.toast('Chopping…', 2);
  } else if (name === 'night') {
    game.clock = 96; // deep into the first night
    p.x = 700;
    p.y = 470;
    p.inv = { wood: 6, stone: 5, berry: 4 };
    p.torch = true;
    game.structures.campfire = { x: 700, y: 430, lit: true };
    game.structures.shelter = { x: 560, y: 480 };
    game.wolves.list = [
      makeScoutWolf(880, 420),
      makeScoutWolf(860, 520),
      makeScoutWolf(540, 330),
    ];
    game.toast('Night — stay in the firelight', 3);
  } else if (name === 'build') {
    game.clock = 58;
    p.x = 660;
    p.y = 470;
    p.inv = { wood: 6, stone: 5, berry: 4 };
    game.structures.campfire = { x: 700, y: 430, lit: true };
    game.structures.shelter = { x: 560, y: 480 };
    game.built = 2;
    game.toast('Shelter built — rest near it to recover', 3);
  }
  game.cycle = cycleInfo(game.clock);
  game.day = game.cycle.day;
}

if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  drawGame(ctx, game, game.animT);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
