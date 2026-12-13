// Run state machine: map -> room (combat / elite / rest / shop / event / treasure / boss)
// -> rewards -> map ... until the Warden falls or the climber does.

import { Rng } from './rng.js';
import { CARDS, STARTER_DECK, REWARD_POOL, makeCardInstance } from './cards.js';
import { ENCOUNTERS } from './enemies.js';
import { RELICS, POTIONS, RELIC_POOL, POTION_POOL } from './relics.js';
import { generateMap, nodeById, availableNodes } from './map.js';
import { startCombat } from './combat.js';

export function newRun(seed) {
  const rng = new Rng(seed);
  return {
    seed,
    rng,
    screen: 'title',
    floor: 0,
    hp: 80,
    maxHp: 80,
    gold: 99,
    deck: STARTER_DECK.map((id) => makeCardInstance(id)),
    relics: [],
    potions: [null, null, null],
    map: generateMap(rng),
    currentNodeId: null,
    combat: null,
    combatKind: null,
    reward: null,
    shop: null,
    event: null,
    phoenixUsed: false,
    stats: { combats: 0, elites: 0, cardsPlayed: 0, goldEarned: 0 },
    message: '',
  };
}

export function startClimb(run) {
  run.screen = 'map';
}

export function enterNode(run, nodeId) {
  const node = nodeById(run.map, nodeId);
  if (!node) return;
  node.visited = true;
  run.currentNodeId = nodeId;
  run.floor = node.floor + 1;
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
    run.combatKind = node.type;
    run.combat = startCombat(run, pickEncounter(run, node.type), run.rng);
    run.screen = 'combat';
  } else if (node.type === 'rest') {
    run.screen = 'rest';
  } else if (node.type === 'shop') {
    run.shop = rollShop(run);
    run.screen = 'shop';
  } else if (node.type === 'treasure') {
    run.reward = { gold: 0, cards: [], relic: rollRelic(run), potion: null, treasure: true };
    run.screen = 'reward';
  } else {
    run.event = rollEvent(run);
    run.screen = 'event';
  }
}

function pickEncounter(run, kind) {
  if (kind === 'boss') return ENCOUNTERS.boss[0].slice();
  if (kind === 'elite') return run.rng.pick(ENCOUNTERS.elite).slice();
  const band = run.floor <= 4 ? 'early' : run.floor <= 9 ? 'mid' : 'late';
  return run.rng.pick(ENCOUNTERS[band]).slice();
}

export function combatFinished(run) {
  const combat = run.combat;
  if (!combat || !combat.over) return;
  if (!combat.won) {
    run.screen = 'defeat';
    return;
  }
  run.stats.combats += 1;
  if (run.combatKind === 'elite') run.stats.elites += 1;
  if (run.combatKind === 'boss') {
    run.screen = 'victory';
    return;
  }
  run.reward = rollReward(run, run.combatKind);
  run.screen = 'reward';
}

export function rollReward(run, kind) {
  const rng = run.rng;
  let gold = kind === 'elite' ? rng.int(35, 55) : rng.int(12, 28);
  if (run.relics.includes('goldenIdol')) gold = Math.floor(gold * 1.25);
  const cards = [];
  const seen = new Set();
  while (cards.length < 3) {
    const id = rollRewardCard(run);
    if (seen.has(id)) continue;
    seen.add(id);
    cards.push(id);
  }
  return {
    gold,
    cards,
    relic: kind === 'elite' ? rollRelic(run) : null,
    potion: rng.chance(0.4) ? rng.pick(POTION_POOL) : null,
    cardTaken: false,
  };
}

function rollRewardCard(run) {
  const roll = run.rng.next();
  const rarity = roll < 0.08 ? 'rare' : roll < 0.42 ? 'uncommon' : 'common';
  const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === rarity);
  return run.rng.pick(pool);
}

export function rollRelic(run) {
  const pool = RELIC_POOL.filter((id) => !run.relics.includes(id));
  if (!pool.length) return null;
  return run.rng.pick(pool);
}

export function gainRelic(run, relicId) {
  if (!relicId || run.relics.includes(relicId)) return;
  run.relics.push(relicId);
  if (relicId === 'cursedBell') {
    run.maxHp += 10;
    run.hp += 10;
  }
  if (relicId === 'whetstone') {
    const upgradable = run.rng.shuffle(run.deck.filter((c) => !c.upgraded));
    for (const c of upgradable.slice(0, 2)) c.upgraded = true;
  }
}

export function gainPotion(run, potionId) {
  const slot = run.potions.indexOf(null);
  if (slot < 0) return false;
  run.potions[slot] = potionId;
  return true;
}

export function claimRewardGold(run) {
  if (!run.reward || !run.reward.gold) return;
  run.gold += run.reward.gold;
  run.stats.goldEarned += run.reward.gold;
  run.reward.gold = 0;
}

export function takeRewardCard(run, cardId) {
  run.deck.push(makeCardInstance(cardId));
  run.reward.cardTaken = true;
}

export function leaveRoom(run) {
  run.combat = null;
  run.reward = null;
  run.shop = null;
  run.event = null;
  run.screen = 'map';
}

export function restHeal(run) {
  const amount = Math.floor(run.maxHp * 0.3);
  run.hp = Math.min(run.maxHp, run.hp + amount);
  return amount;
}

export function rollShop(run) {
  const rng = run.rng;
  const cards = [];
  const seen = new Set();
  while (cards.length < 5) {
    const id = rollRewardCard(run);
    if (seen.has(id)) continue;
    seen.add(id);
    const rarity = CARDS[id].rarity;
    const base = rarity === 'rare' ? 150 : rarity === 'uncommon' ? 75 : 50;
    cards.push({ id, price: Math.round(base * rng.next() * 0.2 + base * 0.9), sold: false });
  }
  const relics = [];
  const relicPool = rng.shuffle(RELIC_POOL.filter((id) => !run.relics.includes(id) && RELICS[id].price > 0));
  for (const id of relicPool.slice(0, 2)) {
    relics.push({ id, price: RELICS[id].price, sold: false });
  }
  const potions = rng.shuffle(POTION_POOL).slice(0, 2)
    .map((id) => ({ id, price: POTIONS[id].price, sold: false }));
  return { cards, relics, potions, removePrice: 75, removed: false };
}

export const EVENTS = [
  {
    id: 'shrine', title: 'Shrine of Embers',
    text: 'A stone shrine smoulders in an alcove. The offering bowl is warm. Something here still listens.',
    choices: [
      { label: 'Offer 25 gold', detail: 'Gain a random relic.', apply(run) {
        if (run.gold < 25) return 'You cannot afford the offering.';
        run.gold -= 25;
        const relic = rollRelic(run);
        gainRelic(run, relic);
        return relic ? `The flames accept. You gain ${RELICS[relic].name}.` : 'The flames gutter. Nothing answers.';
      } },
      { label: 'Pray', detail: 'Heal 12 HP.', apply(run) {
        run.hp = Math.min(run.maxHp, run.hp + 12);
        return 'Warmth settles into your bones. +12 HP.';
      } },
      { label: 'Leave', detail: 'Nothing happens.', apply() { return 'You climb on.'; } },
    ],
  },
  {
    id: 'forge', title: 'Abandoned Forge',
    text: 'The anvil is cold but sound, and a whetstone wheel still turns true. Your blade could be keener.',
    choices: [
      { label: 'Sharpen', detail: 'Upgrade a random card.', apply(run) {
        const pool = run.deck.filter((c) => !c.upgraded);
        if (!pool.length) return 'Every card is already keen.';
        const c = run.rng.pick(pool);
        c.upgraded = true;
        return `${CARDS[c.id].name} is upgraded.`;
      } },
      { label: 'Salvage', detail: 'Gain 40 gold.', apply(run) {
        run.gold += 40;
        return 'You pry loose saleable iron. +40 gold.';
      } },
    ],
  },
  {
    id: 'gambler', title: 'The Ash Gambler',
    text: 'A figure in a soot-grey coat shuffles a deck of blank cards. "One wager, climber. The spire loves a wager."',
    choices: [
      { label: 'Wager 30 gold', detail: '50%: win 75 gold. 50%: lose it.', apply(run) {
        if (run.gold < 30) return 'The gambler shakes his head at your empty purse.';
        run.gold -= 30;
        if (run.rng.chance(0.5)) { run.gold += 75; return 'The blank card blooms with gold leaf. +75 gold.'; }
        return 'The card stays blank. The gambler smiles.';
      } },
      { label: 'Refuse', detail: 'Walk away.', apply() { return 'His laughter follows you up the stairs.'; } },
    ],
  },
  {
    id: 'fountain', title: 'Cinder Fountain',
    text: 'Black water steams in a cracked basin. It smells of iron and rain. Climbers swear it mends — or marks.',
    choices: [
      { label: 'Drink deep', detail: 'Heal 20 HP. Add a Wound to your deck.', apply(run) {
        run.hp = Math.min(run.maxHp, run.hp + 20);
        run.deck.push(makeCardInstance('wound'));
        return 'Strength returns, and something gritty settles in your pack. +20 HP, +Wound.';
      } },
      { label: 'Bottle it', detail: 'Gain a random potion.', apply(run) {
        const potion = run.rng.pick(POTION_POOL);
        return gainPotion(run, potion)
          ? `You bottle a ${POTIONS[potion].name}.`
          : 'Your belt is full. The water steams on.';
      } },
      { label: 'Leave', detail: 'Nothing happens.', apply() { return 'You climb on, thirsty.'; } },
    ],
  },
];

export function rollEvent(run) {
  return run.rng.pick(EVENTS);
}

export function reachable(run) {
  return availableNodes(run.map, run.currentNodeId);
}

export function scoreRun(run) {
  return run.floor * 50 + run.stats.combats * 25 + run.stats.elites * 75
    + run.deck.length * 5 + run.relics.length * 40 + run.gold;
}
