// Enemies: each has a move pattern. A move is an intent the player can read before it lands.
// Move kinds: attack (dmg x hits), block, buff (strength), debuff (weak/vulnerable/frail
// on the player), summon, heal, charge (telegraphs a big hit next turn).

function enemy(id, name, hp, art, hue, moves, opts = {}) {
  return { id, name, hp, art, hue, moves, ...opts };
}

export const ENEMIES = {
  cinderImp: enemy('cinderImp', 'Cinder Imp', [18, 22], 'imp', 18, [
    { kind: 'attack', dmg: 6, hits: 1, label: 'Scratch' },
    { kind: 'attack', dmg: 4, hits: 2, label: 'Double Scratch' },
    { kind: 'buff', strength: 2, label: 'Stoke' },
  ]),
  ashRat: enemy('ashRat', 'Ash Rat', [14, 18], 'rat', 40, [
    { kind: 'attack', dmg: 5, hits: 1, label: 'Bite' },
    { kind: 'debuff', weak: 1, label: 'Choking Dust' },
    { kind: 'attack', dmg: 3, hits: 2, label: 'Gnaw' },
  ]),
  sootAcolyte: enemy('sootAcolyte', 'Soot Acolyte', [26, 32], 'acolyte', 265, [
    { kind: 'attack', dmg: 7, hits: 1, label: 'Hex Bolt' },
    { kind: 'block', block: 8, label: 'Ash Ward' },
    { kind: 'debuff', vulnerable: 1, label: 'Mark of Cinders' },
    { kind: 'attack', dmg: 9, hits: 1, label: 'Ember Lance' },
  ]),
  slagBrute: enemy('slagBrute', 'Slag Brute', [42, 50], 'brute', 8, [
    { kind: 'charge', label: 'Winding Up' },
    { kind: 'attack', dmg: 18, hits: 1, label: 'Overhead Smash' },
    { kind: 'attack', dmg: 8, hits: 1, label: 'Backhand' },
    { kind: 'block', block: 10, label: 'Hunker' },
  ]),
  mirrorWraith: enemy('mirrorWraith', 'Mirror Wraith', [30, 36], 'wraith', 190, [
    { kind: 'attack', dmg: 6, hits: 2, label: 'Twin Shards' },
    { kind: 'debuff', weak: 2, label: 'Dulling Gaze' },
    { kind: 'buff', strength: 3, label: 'Refract' },
    { kind: 'attack', dmg: 11, hits: 1, label: 'Shatter' },
  ]),
  furnaceKnight: enemy('furnaceKnight', 'Furnace Knight', [52, 60], 'knight', 28, [
    { kind: 'attack', dmg: 10, hits: 1, label: 'Flame Slash' },
    { kind: 'block', block: 14, buff: 1, label: 'Shield Wall' },
    { kind: 'attack', dmg: 5, hits: 3, label: 'Ember Flurry' },
    { kind: 'debuff', frail: 1, label: 'Searing Heat' },
  ]),
  graveMoth: enemy('graveMoth', 'Grave Moth', [22, 27], 'moth', 120, [
    { kind: 'debuff', weak: 1, vulnerable: 1, label: 'Spore Cloud' },
    { kind: 'attack', dmg: 8, hits: 1, label: 'Wing Buffet' },
    { kind: 'heal', heal: 6, label: 'Sip Ashes' },
  ]),
  bellGolem: enemy('bellGolem', 'Bell Golem', [64, 74], 'golem', 45, [
    { kind: 'attack', dmg: 12, hits: 1, label: 'Toll' },
    { kind: 'block', block: 16, label: 'Bronze Hide' },
    { kind: 'attack', dmg: 7, hits: 2, label: 'Double Toll' },
    { kind: 'buff', strength: 2, label: 'Resonance' },
  ], { elite: true }),
  thornMatriarch: enemy('thornMatriarch', 'Thorn Matriarch', [58, 66], 'matriarch', 330, [
    { kind: 'attack', dmg: 6, hits: 3, label: 'Thorn Volley' },
    { kind: 'summon', summon: 'cinderImp', label: 'Call Brood' },
    { kind: 'debuff', vulnerable: 2, label: 'Barbed Snare' },
    { kind: 'attack', dmg: 14, hits: 1, label: 'Impale' },
  ], { elite: true }),
  ashWarden: enemy('ashWarden', 'The Ashen Warden', [135, 135], 'warden', 0, [
    { kind: 'attack', dmg: 12, hits: 1, label: 'Cinderbrand' },
    { kind: 'debuff', weak: 1, frail: 1, label: 'Ashfall' },
    { kind: 'attack', dmg: 6, hits: 3, label: 'Pyre Blades' },
    { kind: 'buff', strength: 3, label: 'Feed the Pyre' },
    { kind: 'charge', label: 'Raising the Bell' },
    { kind: 'attack', dmg: 30, hits: 1, label: 'Final Toll' },
  ], { boss: true }),
};

export const ENCOUNTERS = {
  early: [
    ['cinderImp', 'cinderImp'],
    ['ashRat', 'ashRat', 'ashRat'],
    ['sootAcolyte'],
    ['cinderImp', 'ashRat'],
    ['graveMoth'],
  ],
  mid: [
    ['slagBrute'],
    ['mirrorWraith', 'cinderImp'],
    ['sootAcolyte', 'sootAcolyte'],
    ['furnaceKnight'],
    ['graveMoth', 'graveMoth'],
    ['mirrorWraith'],
  ],
  late: [
    ['furnaceKnight', 'sootAcolyte'],
    ['slagBrute', 'ashRat'],
    ['mirrorWraith', 'mirrorWraith'],
    ['furnaceKnight', 'graveMoth'],
  ],
  elite: [['bellGolem'], ['thornMatriarch'], ['furnaceKnight', 'mirrorWraith']],
  boss: [['ashWarden']],
};

let enemyUid = 1;
export function spawnEnemy(id, rng, floorScale = 0) {
  const def = ENEMIES[id];
  const hp = rng.int(def.hp[0], def.hp[1]) + floorScale;
  return {
    uid: enemyUid++,
    id,
    name: def.name,
    art: def.art,
    hue: def.hue,
    elite: !!def.elite,
    boss: !!def.boss,
    maxHp: hp,
    hp,
    block: 0,
    strength: 0,
    vulnerable: 0,
    weak: 0,
    poison: 0,
    corpseBomb: false,
    moveIndex: rng.int(0, def.moves.length - 1),
    intent: null,
    alive: true,
  };
}

export function chooseIntent(enemyState, rng) {
  const def = ENEMIES[enemyState.id];
  // Mostly follow the pattern in order; sometimes skip ahead so fights stay readable but alive.
  if (rng.chance(0.25)) enemyState.moveIndex = rng.int(0, def.moves.length - 1);
  const move = def.moves[enemyState.moveIndex % def.moves.length];
  enemyState.moveIndex += 1;
  enemyState.intent = move;
  return move;
}

export function intentDamage(enemyState) {
  const move = enemyState.intent;
  if (!move || move.kind !== 'attack') return null;
  let dmg = move.dmg + enemyState.strength;
  if (enemyState.weak > 0) dmg = Math.floor(dmg * 0.75);
  return { dmg: Math.max(0, dmg), hits: move.hits || 1 };
}

export function intentText(enemyState) {
  const move = enemyState.intent;
  if (!move) return '';
  switch (move.kind) {
    case 'attack': {
      const { dmg, hits } = intentDamage(enemyState);
      return hits > 1 ? `${dmg}×${hits}` : `${dmg}`;
    }
    case 'block': return `Block ${move.block}`;
    case 'buff': return `+${move.strength} Str`;
    case 'debuff': return 'Debuff';
    case 'summon': return 'Summon';
    case 'heal': return `Heal ${move.heal}`;
    case 'charge': return 'Charging…';
    default: return move.label;
  }
}
