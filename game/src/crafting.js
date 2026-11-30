// Crafting: gathering leads to building, and building answers the night.
// Recipes spend one resource to save another — a campfire's light is safety.
export const RECIPES = [
  { key: '1', name: 'Campfire', cost: { wood: 5, stone: 3 }, desc: 'Light that wolves fear' },
  { key: '2', name: 'Shelter', cost: { wood: 8, stone: 0 }, desc: 'Restores 1 HP / 5s nearby' },
  { key: '3', name: 'Torch', cost: { wood: 2, stone: 0 }, desc: 'Carry light with you' },
  { key: '4', name: 'Spear', cost: { wood: 3, stone: 2 }, desc: 'Drive wolves off for good' },
];

export function canAfford(inv, cost) {
  return Object.entries(cost).every(([k, v]) => (inv[k] || 0) >= v);
}

export function pay(inv, cost) {
  for (const [k, v] of Object.entries(cost)) inv[k] -= v;
}

export function craft(game, index) {
  const recipe = RECIPES[index];
  if (!recipe) return;
  const p = game.player;
  if (recipe.name === 'Torch' && p.torch) {
    game.toast('Your torch is already lit', 1.4);
    return;
  }
  if (recipe.name === 'Spear' && p.spear) {
    game.toast('You already carry a spear', 1.4);
    return;
  }
  if (!canAfford(p.inv, recipe.cost)) {
    const need = Object.entries(recipe.cost)
      .filter(([k, v]) => (p.inv[k] || 0) < v)
      .map(([k, v]) => `${v - (p.inv[k] || 0)} more ${k}`)
      .join(', ');
    game.toast(`${recipe.name} needs ${need}`, 1.8);
    return;
  }
  pay(p.inv, recipe.cost);
  const s = game.structures;
  if (recipe.name === 'Campfire') {
    s.campfire = { x: p.x + 44 * p.facing, y: p.y + 26, lit: true };
    game.toast('Campfire lit — wolves fear the light', 2.2);
  } else if (recipe.name === 'Shelter') {
    s.shelter = { x: p.x - 52 * p.facing, y: p.y + 30 };
    game.toast('Shelter built — rest near it to recover', 2.2);
  } else if (recipe.name === 'Torch') {
    p.torch = true;
    game.toast('Torch lit — carry the light with you', 2);
  } else if (recipe.name === 'Spear') {
    p.spear = true;
    game.toast('Spear crafted — Space swings it at wolves', 2);
  }
  game.sfx('craft');
  game.built += 1;
}
