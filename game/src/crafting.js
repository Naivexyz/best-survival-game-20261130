// Emberfall Vale — crafting. Every recipe spends one resource to answer a
// danger: firewood keeps the night's wolves at bay, a spear turns a hunt
// around, a snare turns hunger into food. Costs are the whole design.
export const RECIPES = [
  {
    id: 'campfire', name: 'Campfire', key: '1',
    cost: { wood: 5, stone: 3 },
    desc: 'Light + warmth. Wolves keep their distance. Heals you nearby. Cook berries here.',
    needs: 'Builds a fire at your feet',
  },
  {
    id: 'torch', name: 'Torch', key: '2',
    cost: { wood: 2, fiber: 2 },
    desc: 'A pocket of light. Slows wolves and lets you gather safely after dark.',
    needs: 'Carried light for the night',
  },
  {
    id: 'spear', name: 'Spear', key: '3',
    cost: { wood: 3, stone: 2, fiber: 1 },
    desc: 'Double swing damage. A wolf takes 2 hits instead of 3 — and drops meat.',
    needs: 'Fight back instead of running',
  },
  {
    id: 'snare', name: 'Snare', key: '4',
    cost: { fiber: 3, wood: 1 },
    desc: 'Set it and wait: each dawn it may hold a rabbit (+30 hunger). Costs fiber you could spend on a torch.',
    needs: 'Food that finds you',
  },
  {
    id: 'bandage', name: 'Bandage', key: '5',
    cost: { fiber: 2, herb: 1 },
    desc: 'Restores 25 health right away. Herbs are rare — spend them or bleed.',
    needs: 'Patch yourself up, fast',
  },
  {
    id: 'shelter', name: 'Lean-to Shelter', key: '6',
    cost: { wood: 8, fiber: 4 },
    desc: 'Rain and cold stop draining you. Sleep here to skip to dawn, fed and safe.',
    needs: 'A roof against the storm',
  },
];

export function canAfford(inv, recipe) {
  return Object.entries(recipe.cost).every(([item, n]) => (inv[item] || 0) >= n);
}

export function payCost(inv, recipe) {
  for (const [item, n] of Object.entries(recipe.cost)) inv[item] -= n;
}

export function recipeById(id) {
  return RECIPES.find((r) => r.id === id);
}

export function recipeByKey(key) {
  return RECIPES.find((r) => r.key === key);
}
