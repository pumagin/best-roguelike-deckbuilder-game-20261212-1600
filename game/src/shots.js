// Screenshot staging: ?shot=cover|map|reward|boss builds a real mid-run state through the
// game's own functions, so the screenshots are honest renders of actual gameplay states.

import { makeCardInstance } from './cards.js';
import { enterNode, gainRelic, rollReward } from './run.js';
import { startCombat, playCard, drawCards } from './combat.js';

export function stageShot(run, shot) {
  if (shot === 'cover') stageCoverCombat(run);
  else if (shot === 'map') stageMap(run);
  else if (shot === 'reward') stageReward(run);
  else if (shot === 'boss') stageBoss(run);
  else return false;
  return true;
}

function giveMidRunKit(run) {
  run.floor = 7;
  run.hp = 54;
  run.maxHp = 82;
  run.gold = 186;
  run.deck = [
    'strike', 'strike', 'strike', 'defend', 'defend', 'defend', 'bash',
    'cleave', 'pommel', 'shrug', 'inflame', 'twinStrike', 'venomDart',
    'uppercut', 'metallicize', 'battleTrance', 'ironWave',
  ].map((id, i) => makeCardInstance(id, i === 10 || i === 13));
  gainRelic(run, 'warDrum');
  gainRelic(run, 'kiteShield');
  gainRelic(run, 'emberHeart');
  run.potions = ['firePotion', 'energyPotion', null];
}

function stageCoverCombat(run) {
  giveMidRunKit(run);
  run.combatKind = 'elite';
  run.combat = startCombat(run, ['furnaceKnight', 'sootAcolyte'], run.rng);
  const combat = run.combat;
  // Play Inflame + a Defend so strength, block and a spent hand all show at once.
  const inflame = combat.hand.find((c) => c.id === 'inflame');
  if (inflame) playCard(run, combat, inflame, null, run.rng);
  const defend = combat.hand.find((c) => c.id === 'defend');
  if (defend) playCard(run, combat, defend, null, run.rng);
  drawCards(combat, 2, run.rng);
  const knight = combat.enemies[0];
  knight.hp = Math.floor(knight.maxHp * 0.62);
  knight.vulnerable = 2;
  knight.poison = 3;
  combat.enemies[1].hp = Math.floor(combat.enemies[1].maxHp * 0.8);
  combat.events = [];
  run.screen = 'combat';
}

function stageMap(run) {
  giveMidRunKit(run);
  // Walk a plausible path up the first six floors so visited/current/open all show.
  let nodeId = null;
  for (let step = 0; step < 6; step++) {
    const row = run.map.rows[step];
    const node = nodeId
      ? row.find((n) => {
          const prev = run.map.rows[step - 1].find((p) => p.id === nodeId);
          return prev && prev.next.includes(n.id);
        }) || row[0]
      : row[1] || row[0];
    node.visited = true;
    nodeId = node.id;
  }
  run.currentNodeId = nodeId;
  run.floor = 6;
  run.screen = 'map';
}

function stageReward(run) {
  giveMidRunKit(run);
  run.reward = rollReward(run, 'elite');
  run.reward.cards = ['bludgeon', 'demonForm', 'corpseExplosion'];
  run.reward.gold = 47;
  run.reward.potion = 'strengthPotion';
  if (!run.reward.relic) run.reward.relic = 'thornCrown';
  run.screen = 'reward';
}

function stageBoss(run) {
  giveMidRunKit(run);
  run.floor = 16;
  run.hp = 47;
  run.deck.push(makeCardInstance('bludgeon', true), makeCardInstance('demonForm'));
  gainRelic(run, 'thornCrown');
  gainRelic(run, 'anchorCharm');
  run.combatKind = 'boss';
  run.combat = startCombat(run, ['ashWarden'], run.rng);
  const combat = run.combat;
  const warden = combat.enemies[0];
  warden.hp = 96;
  warden.vulnerable = 1;
  warden.poison = 5;
  warden.strength = 3;
  combat.strength = 4;
  combat.playerBlock = 14;
  combat.turn = 6;
  combat.events = [];
  run.screen = 'combat';
}
