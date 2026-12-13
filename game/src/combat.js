// Turn-based card combat: energy, hand/draw/discard/exhaust piles, block, status effects,
// enemy intents. The engine mutates a combat state and appends animation events for the UI.

import { cardDef, isUnplayable, makeCardInstance } from './cards.js';
import { spawnEnemy, chooseIntent, intentDamage } from './enemies.js';

export function startCombat(run, enemyIds, rng) {
  const floorScale = Math.floor(run.floor * 0.45);
  const combat = {
    turn: 0,
    energy: 0,
    maxEnergy: 3,
    drawPile: rng.shuffle(run.deck.map((c) => ({ ...c, rampageBonus: 0 }))),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    enemies: enemyIds.map((id) => spawnEnemy(id, rng, floorScale)),
    playerBlock: 0,
    strength: 0,
    strengthTurn: 0,
    dexterity: 0,
    vulnerable: 0,
    weak: 0,
    frail: 0,
    metallicize: 0,
    demonForm: 0,
    barricade: false,
    juggernaut: 0,
    thornsTurn: 0,
    noDraw: false,
    over: false,
    won: false,
    log: [],
    events: [],
  };
  applyRelicCombatStart(run, combat);
  for (const e of combat.enemies) chooseIntent(e, rng);
  beginPlayerTurn(run, combat, rng);
  return combat;
}

function applyRelicCombatStart(run, combat) {
  const has = (id) => run.relics.includes(id);
  if (has('warDrum')) combat.strength += 1;
  if (has('silkGloves')) combat.dexterity += 1;
  if (has('kiteShield')) combat.playerBlock += 8;
  if (has('bloodVial')) run.hp = Math.min(run.maxHp, run.hp + 2);
  if (has('cursedBell')) combat.drawPile.push(makeCardInstance('wound'));
  combat.firstTurnDrawBonus = has('lanternOil') ? 1 : 0;
  combat.firstTurnEnergyBonus = has('anchorCharm') ? 1 : 0;
}

export function beginPlayerTurn(run, combat, rng) {
  combat.turn += 1;
  combat.noDraw = false;
  combat.thornsTurn = 0;
  if (combat.demonForm > 0) combat.strength += combat.demonForm;
  if (!combat.barricade && combat.turn > 1) combat.playerBlock = 0;
  combat.energy = combat.maxEnergy + (combat.turn === 1 ? combat.firstTurnEnergyBonus : 0);
  const drawCount = 5 + (combat.turn === 1 ? combat.firstTurnDrawBonus : 0);
  drawCards(combat, drawCount, rng);
  combat.events.push({ kind: 'turn', turn: combat.turn });
}

export function drawCards(combat, count, rng) {
  if (combat.noDraw) return;
  for (let i = 0; i < count; i++) {
    if (combat.hand.length >= 10) return;
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      combat.events.push({ kind: 'shuffle' });
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

export function canPlay(combat, instance) {
  if (combat.over || isUnplayable(instance)) return false;
  return cardDef(instance).cost <= combat.energy;
}

export function playCard(run, combat, instance, targetUid, rng) {
  const def = cardDef(instance);
  if (!canPlay(combat, instance)) return false;
  const handIndex = combat.hand.findIndex((c) => c.uid === instance.uid);
  if (handIndex < 0) return false;
  combat.hand.splice(handIndex, 1);
  combat.energy -= def.cost;
  combat.events.push({ kind: 'playCard', uid: instance.uid, id: instance.id, targetUid });
  let exhaustSelf = false;
  for (const [verb, amount, extra] of def.fx) {
    if (verb === 'exhaustSelf') { exhaustSelf = true; continue; }
    applyEffect(run, combat, instance, verb, amount, extra, targetUid, rng);
  }
  if (def.type === 'power' || exhaustSelf) {
    combat.exhaustPile.push(instance);
    onExhaust(run, combat, instance);
  } else {
    combat.discardPile.push(instance);
  }
  checkCombatEnd(run, combat);
  return true;
}

function onExhaust(run, combat, instance) {
  for (const [verb, amount] of cardDef(instance).fx) {
    if (verb === 'energyOnExhaust') combat.energy += amount;
  }
  combat.events.push({ kind: 'exhaust', uid: instance.uid });
}

function livingEnemies(combat) {
  return combat.enemies.filter((e) => e.alive);
}

function targetEnemy(combat, targetUid) {
  return combat.enemies.find((e) => e.uid === targetUid && e.alive) || livingEnemies(combat)[0];
}

export function gainBlock(run, combat, amount) {
  let gained = amount + combat.dexterity;
  if (combat.frail > 0) gained = Math.floor(gained * 0.75);
  gained = Math.max(0, gained);
  combat.playerBlock += gained;
  combat.events.push({ kind: 'block', who: 'player', amount: gained });
  if (combat.juggernaut > 0 && gained > 0) {
    const foes = livingEnemies(combat);
    if (foes.length) damageEnemy(run, combat, foes[0], combat.juggernaut, { raw: true });
  }
  return gained;
}

export function damageEnemy(run, combat, enemy, base, opts = {}) {
  if (!enemy || !enemy.alive) return 0;
  let dmg = base;
  if (!opts.raw) {
    dmg += combat.strength + combat.strengthTurn;
    if (combat.weak > 0) dmg = Math.floor(dmg * 0.75);
  }
  if (enemy.vulnerable > 0 && !opts.ignoreVuln) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  combat.events.push({ kind: 'damage', who: enemy.uid, amount: dealt, blocked });
  if (enemy.hp <= 0) killEnemy(run, combat, enemy);
  return dealt;
}

function killEnemy(run, combat, enemy) {
  enemy.alive = false;
  enemy.hp = 0;
  combat.events.push({ kind: 'death', who: enemy.uid, name: enemy.name });
  if (enemy.corpseBomb) {
    for (const other of livingEnemies(combat)) {
      damageEnemy(run, combat, other, enemy.maxHp, { raw: true, ignoreVuln: true });
    }
  }
}

export function damagePlayer(run, combat, base, attacker) {
  let dmg = Math.max(0, base);
  if (combat.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(combat.playerBlock, dmg);
  combat.playerBlock -= blocked;
  const dealt = dmg - blocked;
  run.hp -= dealt;
  combat.events.push({ kind: 'damage', who: 'player', amount: dealt, blocked });
  if (dealt > 0 && run.relics.includes('thornCrown') && attacker && attacker.alive) {
    damageEnemy(run, combat, attacker, 3, { raw: true });
  }
  if (combat.thornsTurn > 0 && attacker && attacker.alive) {
    damageEnemy(run, combat, attacker, combat.thornsTurn, { raw: true });
  }
  if (run.hp <= 0) {
    if (run.relics.includes('phoenixFeather') && !run.phoenixUsed) {
      run.phoenixUsed = true;
      run.hp = Math.floor(run.maxHp / 2);
      combat.events.push({ kind: 'phoenix' });
    } else {
      run.hp = 0;
      combat.over = true;
      combat.won = false;
    }
  }
  return dealt;
}

function applyEffect(run, combat, instance, verb, amount, extra, targetUid, rng) {
  const target = targetEnemy(combat, targetUid);
  switch (verb) {
    case 'damage': damageEnemy(run, combat, target, amount); break;
    case 'damageAll': for (const e of livingEnemies(combat)) damageEnemy(run, combat, e, amount); break;
    case 'damagePerBlock': damageEnemy(run, combat, target, combat.playerBlock, { raw: true }); break;
    case 'rampage': {
      damageEnemy(run, combat, target, amount + instance.rampageBonus);
      instance.rampageBonus += extra || 5;
      break;
    }
    case 'reaper': {
      let healed = 0;
      for (const e of livingEnemies(combat)) healed += damageEnemy(run, combat, e, amount);
      run.hp = Math.min(run.maxHp, run.hp + healed);
      combat.events.push({ kind: 'heal', amount: healed });
      break;
    }
    case 'block': gainBlock(run, combat, amount); break;
    case 'doubleBlock': combat.playerBlock *= 2; break;
    case 'draw': drawCards(combat, amount, rng); break;
    case 'energy': combat.energy += amount; break;
    case 'strength': combat.strength += amount; break;
    case 'strengthTurn': combat.strengthTurn += amount; break;
    case 'doubleStrength': combat.strength *= 2; break;
    case 'dexterity': combat.dexterity += amount; break;
    case 'vulnerable': if (target) target.vulnerable += amount; break;
    case 'vulnerableAll': for (const e of livingEnemies(combat)) e.vulnerable += amount; break;
    case 'weak': if (target) target.weak += amount; break;
    case 'weakAll': for (const e of livingEnemies(combat)) e.weak += amount; break;
    case 'poison': if (target) target.poison += amount; break;
    case 'poisonAll': for (const e of livingEnemies(combat)) e.poison += amount; break;
    case 'corpseBomb': if (target) target.corpseBomb = true; break;
    case 'enemyStrength': if (target) target.strength += amount; break;
    case 'strengthIfAttacking':
      if (target && target.intent && target.intent.kind === 'attack') combat.strength += amount;
      break;
    case 'loseHp':
      run.hp -= amount;
      combat.events.push({ kind: 'damage', who: 'player', amount, blocked: 0 });
      if (run.hp <= 0) { run.hp = 0; combat.over = true; combat.won = false; }
      break;
    case 'heal': run.hp = Math.min(run.maxHp, run.hp + amount); break;
    case 'metallicize': combat.metallicize += amount; break;
    case 'demonForm': combat.demonForm += amount; break;
    case 'barricade': combat.barricade = true; break;
    case 'juggernaut': combat.juggernaut += amount; break;
    case 'thornsTurn': combat.thornsTurn += amount; break;
    case 'noDraw': combat.noDraw = true; break;
    case 'addBurn': combat.discardPile.push(makeCardInstance('burn')); break;
    case 'exhaustRandom': {
      if (combat.hand.length) {
        const i = rng.int(0, combat.hand.length - 1);
        const [gone] = combat.hand.splice(i, 1);
        combat.exhaustPile.push(gone);
        onExhaust(run, combat, gone);
      }
      break;
    }
    case 'exhaustNonAttacks': {
      const keep = [];
      for (const c of combat.hand) {
        if (cardDef(c).type === 'attack') keep.push(c);
        else { combat.exhaustPile.push(c); onExhaust(run, combat, c); }
      }
      combat.hand = keep;
      break;
    }
    case 'secondWind': {
      let count = 0;
      const keep = [];
      for (const c of combat.hand) {
        if (cardDef(c).type === 'attack') keep.push(c);
        else { combat.exhaustPile.push(c); onExhaust(run, combat, c); count++; }
      }
      combat.hand = keep;
      if (count) gainBlock(run, combat, amount * count);
      break;
    }
    case 'discardToTop': {
      if (combat.discardPile.length) {
        const i = rng.int(0, combat.discardPile.length - 1);
        const [card] = combat.discardPile.splice(i, 1);
        combat.drawPile.push(card);
      }
      break;
    }
    default: break;
  }
}

export function endPlayerTurn(run, combat, rng) {
  if (combat.over) return;
  // Burns in hand bite; metallicize armors up; temporary strength fades.
  for (const c of combat.hand) {
    if (c.id === 'burn') damagePlayer(run, combat, 2, null);
  }
  if (combat.metallicize > 0) gainBlock(run, combat, combat.metallicize);
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  combat.strengthTurn = 0;
  if (combat.vulnerable > 0) combat.vulnerable -= 1;
  if (combat.weak > 0) combat.weak -= 1;
  if (combat.frail > 0) combat.frail -= 1;
  if (combat.over) return;
  enemyPhase(run, combat, rng);
  if (combat.over) return;
  beginPlayerTurn(run, combat, rng);
}

function enemyPhase(run, combat, rng) {
  for (const enemy of combat.enemies) {
    if (!enemy.alive || combat.over) continue;
    // Poison ticks before the enemy acts.
    if (enemy.poison > 0) {
      enemy.hp -= enemy.poison;
      combat.events.push({ kind: 'poison', who: enemy.uid, amount: enemy.poison });
      enemy.poison -= 1;
      if (enemy.hp <= 0) { killEnemy(run, combat, enemy); continue; }
    }
    enemy.block = 0;
    const move = enemy.intent;
    combat.events.push({ kind: 'enemyAct', who: enemy.uid, label: move.label });
    if (move.kind === 'attack') {
      const { dmg, hits } = intentDamage(enemy);
      for (let h = 0; h < hits; h++) {
        damagePlayer(run, combat, dmg, enemy);
        if (combat.over) return;
      }
    } else if (move.kind === 'block') {
      enemy.block += move.block;
      if (move.buff) enemy.strength += move.buff;
    } else if (move.kind === 'buff') {
      enemy.strength += move.strength;
    } else if (move.kind === 'debuff') {
      if (move.weak) combat.weak += move.weak;
      if (move.vulnerable) combat.vulnerable += move.vulnerable;
      if (move.frail) combat.frail += move.frail;
    } else if (move.kind === 'heal') {
      enemy.hp = Math.min(enemy.maxHp, enemy.hp + move.heal);
    } else if (move.kind === 'summon') {
      if (livingEnemies(combat).length < 3) {
        const minion = spawnEnemy(move.summon, rng, 0);
        chooseIntent(minion, rng);
        combat.enemies.push(minion);
        combat.events.push({ kind: 'summon', who: minion.uid });
      }
    }
    if (enemy.vulnerable > 0) enemy.vulnerable -= 1;
    if (enemy.weak > 0) enemy.weak -= 1;
    chooseIntent(enemy, rng);
  }
  checkCombatEnd(run, combat);
}

function checkCombatEnd(run, combat) {
  if (combat.over) return;
  if (livingEnemies(combat).length === 0) {
    combat.over = true;
    combat.won = true;
    if (run.relics.includes('emberHeart')) {
      run.hp = Math.min(run.maxHp, run.hp + 6);
    }
  }
}

export function usePotion(run, combat, potionId, targetUid, rng) {
  const target = targetEnemy(combat, targetUid);
  switch (potionId) {
    case 'firePotion': damageEnemy(run, combat, target, 20, { raw: true }); break;
    case 'blockPotion': gainBlock(run, combat, 12); break;
    case 'strengthPotion': combat.strength += 2; break;
    case 'energyPotion': combat.energy += 2; break;
    case 'swiftPotion': drawCards(combat, 3, rng); break;
    case 'poisonPotion': if (target) target.poison += 8; break;
    case 'regenPotion': run.hp = Math.min(run.maxHp, run.hp + 10); break;
    default: return false;
  }
  combat.events.push({ kind: 'potion', id: potionId });
  checkCombatEnd(run, combat);
  return true;
}
