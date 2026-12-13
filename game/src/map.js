// The spire map: 15 floors of branching rooms ending at the boss, generated from the run seed.

export const NODE_TYPES = {
  combat: { label: 'Combat', icon: 'sword' },
  elite: { label: 'Elite', icon: 'skull' },
  rest: { label: 'Rest Site', icon: 'fire' },
  shop: { label: 'Shop', icon: 'coin' },
  event: { label: 'Unknown', icon: 'question' },
  treasure: { label: 'Treasure', icon: 'chest' },
  boss: { label: 'The Ashen Warden', icon: 'bell' },
};

export const FLOORS = 15;

export function generateMap(rng) {
  const rows = [];
  for (let floor = 0; floor < FLOORS; floor++) {
    const width = floor === 0 ? 3 : rng.int(2, 4);
    const row = [];
    for (let col = 0; col < width; col++) {
      row.push({
        id: `f${floor}c${col}`,
        floor,
        col,
        type: nodeTypeFor(floor, rng),
        next: [],
        visited: false,
      });
    }
    rows.push(row);
  }
  // Connect each node to 1-2 nodes on the next floor, keeping columns near each other.
  for (let floor = 0; floor < FLOORS - 1; floor++) {
    const here = rows[floor];
    const above = rows[floor + 1];
    for (const node of here) {
      const sorted = above
        .map((n) => ({ n, d: Math.abs(n.col / Math.max(1, above.length - 1) - node.col / Math.max(1, here.length - 1)) }))
        .sort((a, b) => a.d - b.d);
      node.next.push(sorted[0].n.id);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].n.id);
    }
    // Make sure every node above is reachable from somewhere.
    for (const target of above) {
      if (!here.some((n) => n.next.includes(target.id))) {
        const from = here[rng.int(0, here.length - 1)];
        from.next.push(target.id);
      }
    }
  }
  const boss = { id: 'boss', floor: FLOORS, col: 0, type: 'boss', next: [], visited: false };
  for (const node of rows[FLOORS - 1]) node.next = ['boss'];
  return { rows, boss };
}

function nodeTypeFor(floor, rng) {
  if (floor === 0) return 'combat';
  if (floor === FLOORS - 1) return 'rest';
  if (floor === 8) return rng.chance(0.7) ? 'treasure' : 'event';
  return rng.weighted([
    ['combat', 46],
    ['event', 20],
    ['elite', floor >= 4 ? 13 : 0],
    ['rest', 12],
    ['shop', 9],
  ]);
}

export function nodeById(map, id) {
  if (id === 'boss') return map.boss;
  for (const row of map.rows) {
    for (const node of row) if (node.id === id) return node;
  }
  return null;
}

export function availableNodes(map, currentId) {
  if (!currentId) return map.rows[0];
  const current = nodeById(map, currentId);
  return current.next.map((id) => nodeById(map, id)).filter(Boolean);
}
