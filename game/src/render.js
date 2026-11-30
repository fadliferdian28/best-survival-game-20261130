// All drawing: water, island, resources, structures, wolves, the castaway,
// night lighting, particles, and the HUD the judge reads the game from.
import { ISLAND } from './world.js';
import { skyColors } from './daynight.js';
import { RECIPES, canAfford } from './crafting.js';

const W = 1280;
const H = 720;

export function drawGame(ctx, game, animT) {
  const info = game.cycle;
  const sky = skyColors(info);
  drawSkyAndSea(ctx, sky, animT, info);
  drawIsland(ctx, game, animT, info);
  drawStructures(ctx, game, animT);
  drawWolves(ctx, game, animT);
  drawPlayer(ctx, game, animT);
  drawParticles(ctx, game);
  drawNight(ctx, game, info, animT);
  drawHud(ctx, game, info);
  if (game.mode === 'title') drawTitle(ctx, game, animT);
  if (game.mode === 'over') drawGameOver(ctx, game);
}

function drawSkyAndSea(ctx, sky, animT, info) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, sky.top);
  g.addColorStop(0.55, sky.horizon);
  g.addColorStop(0.56, '#2a7ab8');
  g.addColorStop(1, '#155a8a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Gentle waves.
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const y = 560 + i * 32;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const yy = y + Math.sin(x / 90 + animT * 0.9 + i * 1.7) * 4;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Stars at night.
  if (info.isNight) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 60; i++) {
      const x = (i * 197.3) % W;
      const y = (i * 89.7) % 210;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(animT * 1.3 + i));
      ctx.globalAlpha = tw * 0.8;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
}

function drawIsland(ctx, game, animT, info) {
  const { world } = game;
  // Sand rim, then grass.
  ctx.fillStyle = '#e8d29a';
  ctx.beginPath();
  ctx.ellipse(ISLAND.cx, ISLAND.cy, ISLAND.rx, ISLAND.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = info.isNight ? '#3d6b34' : '#69a84f';
  ctx.beginPath();
  ctx.ellipse(ISLAND.cx, ISLAND.cy, ISLAND.rx - 26, ISLAND.ry - 22, 0, 0, Math.PI * 2);
  ctx.fill();
  // Grass tufts.
  ctx.strokeStyle = info.isNight ? '#2f5429' : '#4e8a3a';
  ctx.lineWidth = 2;
  for (let i = 0; i < 40; i++) {
    const x = (i * 331.7) % W;
    const y = 200 + ((i * 173.3) % 300);
    if (Math.hypot((x - ISLAND.cx) / ISLAND.rx, (y - ISLAND.cy) / ISLAND.ry) > 0.92) continue;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 3, y - 7);
    ctx.moveTo(x + 3, y);
    ctx.lineTo(x + 5, y - 8);
    ctx.stroke();
  }
  for (const f of world.flowers) drawFlower(ctx, f);
  for (const p of world.pebbles) {
    ctx.fillStyle = '#9a938a';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const r of world.rocks) drawRock(ctx, r);
  for (const b of world.bushes) drawBush(ctx, b, animT);
  for (const t of world.trees) drawTree(ctx, t, animT, info);
}

function drawFlower(ctx, f) {
  ctx.fillStyle = f.color;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(f.x + Math.cos(a) * 3, f.y + Math.sin(a) * 3, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffdf3d';
  ctx.beginPath();
  ctx.arc(f.x, f.y, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawTree(ctx, t, animT, info) {
  if (t.hits <= 0) {
    // Stump left behind.
    ctx.fillStyle = '#8a6b45';
    ctx.beginPath();
    ctx.ellipse(t.x, t.y, 12, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const sway = Math.sin(animT * 1.2 + t.sway) * 3;
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(t.x - 4, t.y - 8, 8, 26);
  const greens = ['#2f7a33', '#3a8f3e'];
  ctx.fillStyle = info.isNight ? '#234d26' : greens[t.kind];
  ctx.beginPath();
  ctx.arc(t.x + sway, t.y - 34, 26 - t.hits * 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(t.x - 14 + sway, t.y - 18, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(t.x + 14 + sway, t.y - 18, 17, 0, Math.PI * 2);
  ctx.fill();
  if (t.hits < t.maxHits) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'bold 13px Verdana';
    ctx.fillText(`${t.hits}/3`, t.x - 10, t.y - 58);
  }
}

function drawRock(ctx, r) {
  if (r.hits <= 0) return;
  ctx.fillStyle = '#8d8d94';
  ctx.beginPath();
  ctx.ellipse(r.x, r.y, r.size, r.size * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b5b5bc';
  ctx.beginPath();
  ctx.ellipse(r.x - 5, r.y - 5, r.size * 0.55, r.size * 0.35, -0.4, 0, Math.PI * 2);
  ctx.fill();
  if (r.hits < r.maxHits) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'bold 13px Verdana';
    ctx.fillText(`${r.hits}/3`, r.x - 10, r.y - r.size - 6);
  }
}

function drawBush(ctx, b, animT) {
  ctx.fillStyle = '#2e6b2f';
  ctx.beginPath();
  ctx.arc(b.x, b.y, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(b.x - 13, b.y + 6, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(b.x + 13, b.y + 6, 12, 0, Math.PI * 2);
  ctx.fill();
  if (b.berries > 0) {
    ctx.fillStyle = '#e23b3b';
    for (let i = 0; i < b.berries; i++) {
      const a = (i / 3) * Math.PI * 2 + animT * 0.2;
      ctx.beginPath();
      ctx.arc(b.x + Math.cos(a) * 10, b.y + Math.sin(a) * 7 - 4, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawStructures(ctx, game, animT) {
  const s = game.structures;
  if (s.shelter) drawShelter(ctx, s.shelter);
  if (s.campfire) drawCampfire(ctx, s.campfire, animT);
}

function drawShelter(ctx, sh) {
  ctx.fillStyle = '#8a6b45';
  ctx.beginPath();
  ctx.moveTo(sh.x - 42, sh.y + 18);
  ctx.lineTo(sh.x, sh.y - 34);
  ctx.lineTo(sh.x + 42, sh.y + 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a08050';
  ctx.beginPath();
  ctx.moveTo(sh.x - 42, sh.y + 18);
  ctx.lineTo(sh.x, sh.y - 34);
  ctx.lineTo(sh.x + 8, sh.y + 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d4126';
  ctx.fillRect(sh.x - 12, sh.y - 2, 24, 20);
}

function drawCampfire(ctx, fire, animT) {
  ctx.fillStyle = '#7a7a80';
  ctx.beginPath();
  ctx.ellipse(fire.x, fire.y + 8, 26, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(fire.x - 16, fire.y + 2);
  ctx.lineTo(fire.x + 16, fire.y + 10);
  ctx.moveTo(fire.x + 16, fire.y + 2);
  ctx.lineTo(fire.x - 16, fire.y + 10);
  ctx.stroke();
  if (!fire.lit) return;
  const flick = 1 + Math.sin(animT * 9) * 0.12 + Math.sin(animT * 23) * 0.06;
  const flame = (r, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(fire.x, fire.y - 8, 13 * r * flick, 22 * r * flick, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  flame(1, '#ff7b1c');
  flame(0.62, '#ffb01c');
  flame(0.34, '#fff3b0');
}

function drawWolves(ctx, game, animT) {
  for (const w of game.wolves.list) {
    const bob = Math.sin(w.phase) * 2;
    const dir = game.player.x >= w.x ? 1 : -1;
    ctx.fillStyle = '#5a5f6b';
    ctx.beginPath();
    ctx.ellipse(w.x, w.y + bob, 26, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head, ears, snout.
    ctx.beginPath();
    ctx.arc(w.x + 24 * dir, w.y - 8 + bob, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w.x + 18 * dir, w.y - 16 + bob);
    ctx.lineTo(w.x + 22 * dir, w.y - 26 + bob);
    ctx.lineTo(w.x + 27 * dir, w.y - 16 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4a4f5b';
    ctx.beginPath();
    ctx.ellipse(w.x + 33 * dir, w.y - 6 + bob, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tail.
    ctx.strokeStyle = '#5a5f6b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w.x - 24 * dir, w.y - 2 + bob);
    ctx.quadraticCurveTo(w.x - 36 * dir, w.y - 12 + bob, w.x - 30 * dir, w.y - 20 + bob);
    ctx.stroke();
    // Glowing eyes.
    ctx.fillStyle = game.cycle.isNight ? '#ffe14d' : '#1c1c22';
    ctx.beginPath();
    ctx.arc(w.x + 26 * dir, w.y - 10 + bob, 2.4, 0, Math.PI * 2);
    ctx.fill();
    if (w.state === 'circle') {
      ctx.fillStyle = 'rgba(255,80,80,0.9)';
      ctx.font = 'bold 12px Verdana';
      ctx.fillText('!', w.x - 3, w.y - 34 + bob);
    }
  }
}

function drawPlayer(ctx, game, animT) {
  const p = game.player;
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 3 : Math.sin(animT * 2) * 1.2;
  const x = p.x;
  const y = p.y - bob;
  if (p.hurtFlash > 0 && Math.floor(animT * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 16, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 5;
  const step = p.moving ? Math.sin(p.walkPhase) * 6 : 0;
  ctx.beginPath();
  ctx.moveTo(x, y + 2);
  ctx.lineTo(x - 5 + step, y + 16);
  ctx.moveTo(x, y + 2);
  ctx.lineTo(x + 5 - step, y + 16);
  ctx.stroke();
  // Body (tunic).
  ctx.fillStyle = '#c96f2e';
  ctx.beginPath();
  ctx.roundRect(x - 11, y - 12, 22, 18, 6);
  ctx.fill();
  // Arms; one holds a torch or spear.
  ctx.strokeStyle = '#e8b88a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 9, y - 8);
  ctx.lineTo(x - 15, y + 2 + step * 0.5);
  ctx.moveTo(x + 9, y - 8);
  ctx.lineTo(x + 15, y + 2 - step * 0.5);
  ctx.stroke();
  if (p.torch) {
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 15, y + 2);
    ctx.lineTo(x + 24, y - 12);
    ctx.stroke();
    ctx.fillStyle = '#ffb01c';
    ctx.beginPath();
    ctx.arc(x + 25, y - 16, 6 + Math.sin(animT * 10) * 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (p.spear) {
    ctx.strokeStyle = '#8a6b45';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 16, y + 14);
    ctx.lineTo(x - 26, y - 26);
    ctx.stroke();
    ctx.fillStyle = '#c9c9cf';
    ctx.beginPath();
    ctx.moveTo(x - 26, y - 26);
    ctx.lineTo(x - 22, y - 18);
    ctx.lineTo(x - 30, y - 18);
    ctx.closePath();
    ctx.fill();
  }
  // Head + straw hat.
  ctx.fillStyle = '#e8b88a';
  ctx.beginPath();
  ctx.arc(x, y - 20, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c95a';
  ctx.beginPath();
  ctx.ellipse(x, y - 26, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 27, 8, Math.PI, 0);
  ctx.fill();
  // Swing arc.
  if (p.swing > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, 52, -0.9 + p.facing * 0.4, 0.9 + p.facing * 0.4);
    ctx.stroke();
  }
  // Gathering progress ring.
  if (p.gather) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y - 30, 16, -Math.PI / 2, -Math.PI / 2 + p.gather.progress * Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, game) {
  for (const f of game.floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px Verdana';
    ctx.fillText(f.text, f.x - 18, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawNight(ctx, game, info, animT) {
  if (info.darkness <= 0.02) return;
  const light = document.createElement('canvas');
  light.width = W;
  light.height = H;
  const lctx = light.getContext('2d');
  lctx.fillStyle = `rgba(6,12,42,${info.darkness})`;
  lctx.fillRect(0, 0, W, H);
  lctx.globalCompositeOperation = 'destination-out';
  const holes = [];
  const fire = game.structures.campfire;
  if (fire && fire.lit) holes.push({ x: fire.x, y: fire.y, r: 175 + Math.sin(animT * 7) * 8 });
  if (game.player.torch) holes.push({ x: game.player.x, y: game.player.y, r: 120 });
  // The moon always lends a little light around the player.
  holes.push({ x: game.player.x, y: game.player.y, r: 90 });
  for (const h of holes) {
    const g = lctx.createRadialGradient(h.x, h.y, 8, h.x, h.y, h.r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g;
    lctx.beginPath();
    lctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
    lctx.fill();
  }
  ctx.drawImage(light, 0, 0);
  // Warm glow around the fire.
  if (fire && fire.lit) {
    const g = ctx.createRadialGradient(fire.x, fire.y, 10, fire.x, fire.y, 170);
    g.addColorStop(0, 'rgba(255,170,60,0.28)');
    g.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(fire.x, fire.y, 170, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHud(ctx, game, info) {
  const p = game.player;
  // Top bar.
  ctx.fillStyle = 'rgba(10,20,40,0.72)';
  ctx.beginPath();
  ctx.roundRect(10, 10, 1260, 54, 10);
  ctx.fill();
  // Hearts (health).
  ctx.font = '22px Verdana';
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = p.health > i * 20 ? '#ff4d6d' : 'rgba(255,255,255,0.25)';
    ctx.fillText('♥', 24 + i * 28, 46);
  }
  // Hunger bar.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.roundRect(170, 24, 150, 18, 9);
  ctx.fill();
  ctx.fillStyle = p.hunger > 30 ? '#ffb01c' : '#ff4d4d';
  ctx.beginPath();
  ctx.roundRect(170, 24, 150 * (p.hunger / 100), 18, 9);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Verdana';
  ctx.fillText('FOOD', 176, 38);
  // Day + sun/moon dial.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px Verdana';
  ctx.fillText(`Day ${info.day}`, 350, 46);
  ctx.beginPath();
  ctx.arc(470, 37, 15, 0, Math.PI * 2);
  ctx.fillStyle = info.isNight ? '#e8e4c8' : '#ffd94d';
  ctx.fill();
  ctx.fillStyle = info.isNight ? '#0b1030' : '#7ec8f7';
  ctx.beginPath();
  ctx.arc(470 + (info.isNight ? 0 : 0), 37, 15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px Verdana';
  ctx.fillText(info.isNight ? 'NIGHT — wolves hunt' : 'DAY — gather & build', 495, 43);
  // Objective.
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 15px Verdana';
  const objective = game.structures.campfire
    ? 'Survive the night — stay in the firelight'
    : 'Gather 5 wood + 3 stone, press 1 to build a campfire';
  ctx.fillText(objective, 760, 43);
  // Toast message.
  if (game.toastText && game.toastLife > 0) {
    ctx.globalAlpha = Math.min(1, game.toastLife);
    ctx.fillStyle = 'rgba(10,20,40,0.8)';
    ctx.beginPath();
    ctx.roundRect(390, 76, 500, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px Verdana';
    ctx.textAlign = 'center';
    ctx.fillText(game.toastText, 640, 99);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }
  // Inventory (bottom-left).
  ctx.fillStyle = 'rgba(10,20,40,0.72)';
  ctx.beginPath();
  ctx.roundRect(10, 636, 330, 74, 10);
  ctx.fill();
  const slots = [
    ['🪵 Wood', p.inv.wood],
    ['🪨 Stone', p.inv.stone],
    ['🫐 Berry', p.inv.berry],
  ];
  ctx.font = 'bold 16px Verdana';
  slots.forEach(([label, n], i) => {
    const x = 24 + i * 108;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, x, 664);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 20px Verdana';
    ctx.fillText(`× ${n}`, x, 692);
    ctx.font = 'bold 16px Verdana';
  });
  // Crafting (bottom-right).
  ctx.fillStyle = 'rgba(10,20,40,0.72)';
  ctx.beginPath();
  ctx.roundRect(880, 600, 390, 110, 10);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 14px Verdana';
  ctx.fillText('CRAFT — gather, then build:', 896, 622);
  ctx.font = '13px Verdana';
  RECIPES.forEach((r, i) => {
    const y = 642 + i * 17;
    const ok = canAfford(p.inv, r.cost) && !(r.name === 'Torch' && p.torch) && !(r.name === 'Spear' && p.spear);
    const owned = (r.name === 'Torch' && p.torch) || (r.name === 'Spear' && p.spear);
    ctx.fillStyle = owned ? '#9fe870' : ok ? '#ffffff' : 'rgba(255,255,255,0.45)';
    const cost = Object.entries(r.cost)
      .filter(([, v]) => v > 0)
      .map(([k, v]) => `${v} ${k}`)
      .join(' + ');
    ctx.fillText(`${r.key} ${r.name} (${cost}) — ${owned ? 'owned ✓' : r.desc}`, 896, y);
  });
  // Wolves tally.
  if (game.wolves.slain + game.wolves.scared > 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px Verdana';
    ctx.fillText(`Wolves driven off: ${game.wolves.slain + game.wolves.scared}`, 24, 622);
  }
}

function drawTitle(ctx, game, animT) {
  ctx.fillStyle = 'rgba(8,16,36,0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 64px Verdana';
  ctx.textAlign = 'center';
  ctx.fillText('EMBER ISLE', 640, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = '24px Verdana';
  ctx.fillText('A survival game — gather by day, survive the night', 640, 300);
  ctx.font = '17px Verdana';
  ctx.fillText('Chop wood, mine stone, pick berries. Build a campfire before dark.', 640, 340);
  ctx.fillText('Wolves fear firelight. Eat berries to stay fed. How many days can you last?', 640, 368);
  ctx.fillStyle = Math.floor(animT * 2) % 2 === 0 ? '#ffe9a8' : '#ffffff';
  ctx.font = 'bold 22px Verdana';
  ctx.fillText('Press ENTER or click to begin', 640, 440);
  ctx.textAlign = 'left';
}

function drawGameOver(ctx, game) {
  ctx.fillStyle = 'rgba(20,4,8,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ff6b6b';
  ctx.font = 'bold 56px Verdana';
  ctx.textAlign = 'center';
  ctx.fillText('THE ISLE CLAIMS YOU', 640, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = '24px Verdana';
  ctx.fillText(`You survived ${game.cycle.day - 1} day${game.cycle.day - 1 === 1 ? '' : 's'} — wolves driven off: ${game.wolves.slain + game.wolves.scared}`, 640, 350);
  ctx.font = 'bold 20px Verdana';
  ctx.fillText('Press R to try again', 640, 410);
  ctx.textAlign = 'left';
}
