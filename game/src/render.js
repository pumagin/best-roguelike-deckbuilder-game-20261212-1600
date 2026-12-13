// DOM rendering for every screen: title, map, combat, reward, rest, shop, event, endings.
// Interactions are data-action attributes; main.js owns the event wiring.

import { CARDS, cardDef, isUnplayable } from './cards.js';
import { intentText, intentDamage } from './enemies.js';
import { RELICS, POTIONS } from './relics.js';
import { NODE_TYPES, nodeById } from './map.js';
import { reachable, scoreRun } from './run.js';
import { canPlay } from './combat.js';
import { icon, creatureArt, cardArtIcon } from './art.js';

export function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

export function renderApp(run, ui) {
  let body = '';
  switch (run.screen) {
    case 'title': body = titleScreen(run); break;
    case 'map': body = mapScreen(run); break;
    case 'combat': body = combatScreen(run, ui); break;
    case 'reward': body = rewardScreen(run); break;
    case 'rest': body = restScreen(run, ui); break;
    case 'shop': body = shopScreen(run, ui); break;
    case 'event': body = eventScreen(run, ui); break;
    case 'victory': body = endScreen(run, true); break;
    case 'defeat': body = endScreen(run, false); break;
    default: body = titleScreen(run);
  }
  const overlay = ui.showDeck ? deckOverlay(run) : ui.showHelp ? helpOverlay() : '';
  return `${topBar(run, ui)}<main class="stage">${body}</main>${overlay}
    <div id="fx-layer"></div>`;
}

function topBar(run, ui) {
  const relics = run.relics.map((id) => {
    const r = RELICS[id];
    return `<span class="relic-chip" title="${esc(r.name)} — ${esc(r.text)}">${icon(r.icon, 16)}</span>`;
  }).join('');
  const potions = run.potions.map((id, i) => {
    if (!id) return '<span class="potion-slot empty"></span>';
    const p = POTIONS[id];
    const armed = ui.armedPotion === i ? ' armed' : '';
    return `<button class="potion-slot${armed}" data-action="potion" data-index="${i}"
      title="${esc(p.name)} — ${esc(p.text)} (click to use)">${icon(p.icon, 17)}</button>`;
  }).join('');
  return `<header class="topbar">
    <div class="brand">${icon('flame', 20)}<span>ASHFALL SPIRE</span></div>
    <div class="top-stats">
      <span class="stat hp">${icon('heart', 16)} ${run.hp}/${run.maxHp}</span>
      <span class="stat gold">${icon('coin', 16)} ${run.gold}</span>
      <span class="stat floor">Floor ${Math.max(1, run.floor)}/16</span>
      <span class="potion-row">${potions}</span>
      <span class="relic-row">${relics}</span>
    </div>
    <div class="top-actions">
      <button class="ghost-btn" data-action="deck">Deck (${run.deck.length})</button>
      <button class="ghost-btn" data-action="help">How to play</button>
      <button class="ghost-btn" data-action="mute">${ui.muted ? 'Unmute' : 'Mute'}</button>
    </div>
  </header>`;
}

function titleScreen(run) {
  return `<section class="title-screen">
    <div class="title-art">${creatureArt('warden', 16, 300)}</div>
    <h1 class="game-title">ASHFALL<br>SPIRE</h1>
    <p class="tagline">A roguelike deckbuilder. Climb 16 floors of ash and bell-metal,
      draft a deck card by card, read every enemy's intent, and silence the Ashen Warden.</p>
    <div class="title-features">
      <span>${icon('sword', 15)} 40+ cards</span>
      <span>${icon('skull', 15)} Elites &amp; a boss</span>
      <span>${icon('star', 15)} Relics &amp; potions</span>
      <span>${icon('eye', 15)} Seeded runs</span>
    </div>
    <button class="big-btn" data-action="start">Begin the Climb</button>
    <p class="seed-line">Seed <b>${esc(run.seed)}</b> · add <code>?seed=word</code> to the URL to replay a run</p>
    <div class="howto">
      <p><b>Combat:</b> you have 3 Energy each turn. Click a card to play it — targeted cards
      then ask for an enemy. The icon above each enemy is its intent: the exact damage it
      will deal. Block absorbs damage and fades next turn.</p>
      <p><b>The climb:</b> pick your path on the map. Elites guard relics, rest sites heal or
      upgrade, shops sell cards, and the Warden waits at the top. Death is permanent — the
      deck you draft is the run you get.</p>
      <p><b>Keys:</b> 1–9 play a card · E or Space ends the turn · D views your deck.</p>
    </div>
  </section>`;
}

function mapScreen(run) {
  const open = new Set(reachable(run).map((n) => n.id));
  const W = 760;
  const H = 552;
  const pos = (node) => {
    const row = node.type === 'boss' ? [node] : run.map.rows[node.floor];
    const x = 110 + ((node.col + 0.5) / row.length) * (W - 220);
    const y = H - 34 - node.floor * ((H - 68) / 15);
    return { x, y };
  };
  let edges = '';
  const all = run.map.rows.flat().concat([run.map.boss]);
  for (const node of all) {
    for (const nextId of node.next) {
      const a = pos(node);
      const b = pos(nodeById(run.map, nextId));
      const lit = run.currentNodeId === node.id && open.has(nextId);
      edges += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"
        class="map-edge${lit ? ' lit' : ''}"/>`;
    }
  }
  let nodes = '';
  for (const node of all) {
    const { x, y } = pos(node);
    const meta = NODE_TYPES[node.type];
    const state = node.id === run.currentNodeId ? 'current'
      : open.has(node.id) ? 'open'
      : node.visited ? 'visited' : 'locked';
    const r = node.type === 'boss' ? 30 : 21;
    nodes += `<g class="map-node ${node.type} ${state}" data-action="node" data-id="${node.id}"
        transform="translate(${x} ${y})">
      <circle r="${r}"/>
      <g transform="translate(-11 -11) scale(0.92)"><path d="" /></g>
      <foreignObject x="-12" y="-12" width="24" height="24"><div class="node-icon">${icon(meta.icon, 24)}</div></foreignObject>
      <title>${meta.label} — floor ${node.floor + 1}</title>
    </g>`;
  }
  return `<section class="map-screen">
    <h2 class="screen-title">Choose your path</h2>
    <p class="screen-sub">Floor ${Math.max(1, run.floor)} of 16 · glowing rooms are reachable ·
      ${icon('skull', 14)} elite &nbsp; ${icon('fire', 14)} rest &nbsp; ${icon('coin', 14)} shop &nbsp;
      ${icon('question', 14)} unknown &nbsp; ${icon('chest', 14)} treasure</p>
    <svg class="map-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Spire map">${edges}${nodes}</svg>
  </section>`;
}

export function cardHtml(instance, opts = {}) {
  const def = cardDef(instance);
  const classes = ['card', def.type, def.rarity];
  if (opts.playable) classes.push('playable');
  if (opts.selected) classes.push('selected');
  if (opts.small) classes.push('small');
  if (isUnplayable(instance)) classes.push('unplayable');
  const cost = isUnplayable(instance) ? '—' : def.cost;
  return `<div class="${classes.join(' ')}" data-action="${opts.action || 'card'}"
      data-uid="${instance.uid}" data-id="${instance.id}" ${opts.extra || ''}>
    <div class="card-cost">${cost}</div>
    <div class="card-name">${esc(def.name)}</div>
    <div class="card-art">${icon(cardArtIcon(def), opts.small ? 30 : 44)}</div>
    <div class="card-type">${def.type} · ${def.rarity}</div>
    <div class="card-text">${esc(def.text)}</div>
  </div>`;
}

function statusChips(entity, isPlayer, combat) {
  const chips = [];
  const add = (label, value, cls) => {
    if (value) chips.push(`<span class="chip ${cls}">${label} ${value}</span>`);
  };
  if (isPlayer) {
    add('STR', combat.strength + combat.strengthTurn, 'buff');
    add('DEX', combat.dexterity, 'buff');
    add('Vuln', combat.vulnerable, 'debuff');
    add('Weak', combat.weak, 'debuff');
    add('Frail', combat.frail, 'debuff');
    add('Metal', combat.metallicize, 'buff');
    add('Demon', combat.demonForm, 'buff');
    if (combat.barricade) chips.push('<span class="chip buff">Barricade</span>');
    if (combat.juggernaut) add('Jugger', combat.juggernaut, 'buff');
  } else {
    add('STR', entity.strength, 'buff');
    add('Vuln', entity.vulnerable, 'debuff');
    add('Weak', entity.weak, 'debuff');
    add('Poison', entity.poison, 'poison');
    if (entity.corpseBomb) chips.push('<span class="chip poison">Corpse Bomb</span>');
  }
  return chips.length ? `<div class="chips">${chips.join('')}</div>` : '';
}

function hpBar(hp, maxHp, block) {
  const pct = Math.max(0, Math.round((hp / maxHp) * 100));
  return `<div class="hpbar">
    <div class="hpfill" style="width:${pct}%"></div>
    <span class="hptext">${hp}/${maxHp}</span>
    ${block > 0 ? `<span class="block-badge">${icon('shield', 14)} ${block}</span>` : ''}
  </div>`;
}

function intentHtml(enemy) {
  const move = enemy.intent;
  if (!move) return '';
  const dmg = intentDamage(enemy);
  const iconName = move.kind === 'attack' ? 'sword'
    : move.kind === 'block' ? 'shield'
    : move.kind === 'buff' ? 'star'
    : move.kind === 'debuff' ? 'eye'
    : move.kind === 'summon' ? 'skull'
    : move.kind === 'heal' ? 'heart' : 'bolt';
  const cls = move.kind === 'attack' && dmg && dmg.dmg * dmg.hits >= 15 ? 'intent big' : 'intent';
  return `<div class="${cls}" title="Intent: ${esc(move.label)}">
    ${icon(iconName, 17)}<span>${esc(intentText(enemy))}</span></div>`;
}

function combatScreen(run, ui) {
  const combat = run.combat;
  const enemies = combat.enemies.filter((e) => e.alive).map((enemy) => `
    <div class="enemy ${enemy.boss ? 'boss' : ''} ${ui.targeting ? 'targetable' : ''}"
        data-action="enemy" data-uid="${enemy.uid}">
      ${intentHtml(enemy)}
      <div class="enemy-art">${creatureArt(enemy.art, enemy.hue, enemy.boss ? 230 : 180)}</div>
      <div class="enemy-name">${esc(enemy.name)}${enemy.elite ? ' · Elite' : ''}</div>
      ${hpBar(enemy.hp, enemy.maxHp, enemy.block)}
      ${statusChips(enemy, false, combat)}
    </div>`).join('');
  const hand = combat.hand.map((instance, i) => {
    const playable = canPlay(combat, instance);
    const mid = (combat.hand.length - 1) / 2;
    const rot = (i - mid) * 3.2;
    const lift = Math.abs(i - mid) * 7;
    return `<div class="hand-slot" style="transform: rotate(${rot}deg) translateY(${lift}px)">
      ${cardHtml(instance, { playable, selected: ui.selectedUid === instance.uid })}
      <span class="key-hint">${i + 1}</span>
    </div>`;
  }).join('');
  const energyPips = Array.from({ length: Math.max(combat.maxEnergy, combat.energy) }, (_, i) =>
    `<span class="pip ${i < combat.energy ? 'on' : ''}"></span>`).join('');
  return `<section class="combat-screen">
    <div class="arena">
      <div class="hero-side">
        <div class="enemy-art hero-art">${creatureArt('hero', 210, 180)}</div>
        <div class="enemy-name">The Climber</div>
        ${hpBar(run.hp, run.maxHp, combat.playerBlock)}
        ${statusChips(null, true, combat)}
      </div>
      <div class="enemies">${enemies}</div>
    </div>
    <div class="combat-bar">
      <div class="pile" title="Draw pile">${icon('eye', 16)} Draw ${combat.drawPile.length}</div>
      <div class="energy" title="Energy">${energyPips}<span class="energy-num">${combat.energy}/${combat.maxEnergy}</span></div>
      <div class="turn-label">Turn ${combat.turn}${ui.targeting ? ' · choose a target' : ''}</div>
      <button class="end-turn" data-action="endTurn">End Turn ${icon('bolt', 15)}</button>
      <div class="pile" title="Discard pile">Discard ${combat.discardPile.length}</div>
      <div class="pile" title="Exhaust pile">Exhaust ${combat.exhaustPile.length}</div>
    </div>
    <div class="hand">${hand || '<p class="empty-hand">No cards in hand.</p>'}</div>
  </section>`;
}

function rewardScreen(run) {
  const reward = run.reward;
  const title = reward.treasure ? 'Treasure!' : 'Victory!';
  const cardChoices = reward.cards && reward.cards.length && !reward.cardTaken
    ? `<h3>Add a card to your deck</h3>
       <div class="choice-row">${reward.cards.map((id) =>
         cardHtml({ uid: 0, id, upgraded: false }, { action: 'rewardCard', extra: `data-card="${id}"` })).join('')}</div>
       <button class="ghost-btn" data-action="skipCard">Skip card</button>`
    : '';
  return `<section class="panel-screen">
    <h2 class="screen-title">${title}</h2>
    <div class="reward-list">
      ${reward.gold ? `<button class="reward-row" data-action="rewardGold">
        ${icon('coin', 18)} Take ${reward.gold} gold</button>` : ''}
      ${reward.potion ? `<button class="reward-row" data-action="rewardPotion">
        ${icon(POTIONS[reward.potion].icon, 18)} ${esc(POTIONS[reward.potion].name)} — ${esc(POTIONS[reward.potion].text)}</button>` : ''}
      ${reward.relic ? `<button class="reward-row" data-action="rewardRelic">
        ${icon(RELICS[reward.relic].icon, 18)} ${esc(RELICS[reward.relic].name)} — ${esc(RELICS[reward.relic].text)}</button>` : ''}
    </div>
    ${cardChoices}
    <button class="big-btn" data-action="leave">Continue climbing</button>
  </section>`;
}

function restScreen(run, ui) {
  if (ui.restMode === 'upgrade') {
    const upgradable = run.deck.filter((c) => !c.upgraded);
    return `<section class="panel-screen">
      <h2 class="screen-title">Smith: choose a card to upgrade</h2>
      <div class="deck-grid">${upgradable.map((c) =>
        cardHtml(c, { small: true, action: 'upgradeCard' })).join('') || '<p>Nothing left to upgrade.</p>'}</div>
      <button class="ghost-btn" data-action="restBack">Back</button>
    </section>`;
  }
  const heal = Math.floor(run.maxHp * 0.3);
  return `<section class="panel-screen">
    <div class="rest-art">${icon('fire', 72)}</div>
    <h2 class="screen-title">Rest Site</h2>
    <p class="screen-sub">The ash settles. For a moment, the spire is quiet. (${run.hp}/${run.maxHp} HP)</p>
    <div class="choice-row">
      <button class="choice-card" data-action="restHeal">${icon('heart', 30)}
        <b>Rest</b><span>Heal ${heal} HP (30% of max)</span></button>
      <button class="choice-card" data-action="restSmith">${icon('sword', 30)}
        <b>Smith</b><span>Upgrade a card in your deck</span></button>
    </div>
  </section>`;
}

function shopScreen(run, ui) {
  const shop = run.shop;
  if (ui.shopMode === 'remove') {
    return `<section class="panel-screen">
      <h2 class="screen-title">Card removal: choose a card (${shop.removePrice} gold)</h2>
      <div class="deck-grid">${run.deck.map((c) =>
        cardHtml(c, { small: true, action: 'removeCard' })).join('')}</div>
      <button class="ghost-btn" data-action="shopBack">Back to shop</button>
    </section>`;
  }
  const cardRow = shop.cards.map((item, i) => `
    <div class="shop-item ${item.sold ? 'sold' : ''}">
      ${cardHtml({ uid: 0, id: item.id, upgraded: false }, { small: true, action: 'none' })}
      <button class="buy-btn" data-action="buyCard" data-index="${i}" ${item.sold ? 'disabled' : ''}>
        ${item.sold ? 'Sold' : `${icon('coin', 14)} ${item.price}`}</button>
    </div>`).join('');
  const relicRow = shop.relics.map((item, i) => `
    <div class="shop-item wide ${item.sold ? 'sold' : ''}">
      <div class="shop-relic">${icon(RELICS[item.id].icon, 34)}
        <b>${esc(RELICS[item.id].name)}</b><span>${esc(RELICS[item.id].text)}</span></div>
      <button class="buy-btn" data-action="buyRelic" data-index="${i}" ${item.sold ? 'disabled' : ''}>
        ${item.sold ? 'Sold' : `${icon('coin', 14)} ${item.price}`}</button>
    </div>`).join('');
  const potionRow = shop.potions.map((item, i) => `
    <div class="shop-item wide ${item.sold ? 'sold' : ''}">
      <div class="shop-relic">${icon(POTIONS[item.id].icon, 34)}
        <b>${esc(POTIONS[item.id].name)}</b><span>${esc(POTIONS[item.id].text)}</span></div>
      <button class="buy-btn" data-action="buyPotion" data-index="${i}" ${item.sold ? 'disabled' : ''}>
        ${item.sold ? 'Sold' : `${icon('coin', 14)} ${item.price}`}</button>
    </div>`).join('');
  return `<section class="panel-screen shop">
    <h2 class="screen-title">The Ash Merchant</h2>
    <p class="screen-sub">"Cards, relics, potions — everything the spire took, priced to move."
      You have ${icon('coin', 14)} ${run.gold}.</p>
    <div class="shop-row">${cardRow}</div>
    <div class="shop-row">${relicRow}${potionRow}
      <div class="shop-item wide ${shop.removed ? 'sold' : ''}">
        <div class="shop-relic">${icon('skull', 34)}<b>Card Removal</b>
          <span>Remove a card from your deck, forever.</span></div>
        <button class="buy-btn" data-action="shopRemove" ${shop.removed ? 'disabled' : ''}>
          ${shop.removed ? 'Used' : `${icon('coin', 14)} ${shop.removePrice}`}</button>
      </div>
    </div>
    ${ui.message ? `<p class="message">${esc(ui.message)}</p>` : ''}
    <button class="big-btn" data-action="leave">Leave shop</button>
  </section>`;
}

function eventScreen(run, ui) {
  const event = run.event;
  if (ui.eventResult) {
    return `<section class="panel-screen">
      <h2 class="screen-title">${esc(event.title)}</h2>
      <p class="event-text">${esc(ui.eventResult)}</p>
      <button class="big-btn" data-action="leave">Continue climbing</button>
    </section>`;
  }
  return `<section class="panel-screen">
    <div class="rest-art">${icon('question', 64)}</div>
    <h2 class="screen-title">${esc(event.title)}</h2>
    <p class="event-text">${esc(event.text)}</p>
    <div class="choice-column">
      ${event.choices.map((choice, i) => `
        <button class="choice-card wide" data-action="eventChoice" data-index="${i}">
          <b>${esc(choice.label)}</b><span>${esc(choice.detail)}</span>
        </button>`).join('')}
    </div>
  </section>`;
}

function endScreen(run, won) {
  return `<section class="panel-screen end">
    <div class="title-art">${creatureArt(won ? 'hero' : 'warden', won ? 45 : 0, 240)}</div>
    <h2 class="screen-title huge">${won ? 'THE BELL FALLS SILENT' : 'THE ASH CLAIMS YOU'}</h2>
    <p class="event-text">${won
      ? 'The Ashen Warden crumbles into cinders. Above the spire, for the first time in an age, the sky is clear.'
      : `Your climb ends on floor ${run.floor}. The spire keeps your deck — shuffle up and try again.`}</p>
    <div class="score-grid">
      <span>Floors climbed<b>${run.floor}</b></span>
      <span>Combats won<b>${run.stats.combats}</b></span>
      <span>Elites slain<b>${run.stats.elites}</b></span>
      <span>Cards in deck<b>${run.deck.length}</b></span>
      <span>Relics<b>${run.relics.length}</b></span>
      <span>Score<b>${scoreRun(run)}</b></span>
    </div>
    <button class="big-btn" data-action="restart">Climb again</button>
    <p class="seed-line">Seed <b>${esc(run.seed)}</b></p>
  </section>`;
}

function deckOverlay(run) {
  const sorted = run.deck.slice().sort((a, b) =>
    CARDS[a.id].name.localeCompare(CARDS[b.id].name));
  return `<div class="overlay" data-action="closeOverlay">
    <div class="overlay-box" >
      <h2>Your deck (${run.deck.length} cards)</h2>
      <div class="deck-grid">${sorted.map((c) => cardHtml(c, { small: true, action: 'none' })).join('')}</div>
      <button class="big-btn" data-action="closeOverlay">Close</button>
    </div>
  </div>`;
}

function helpOverlay() {
  return `<div class="overlay" data-action="closeOverlay">
    <div class="overlay-box narrow">
      <h2>How to play</h2>
      <p><b>Goal:</b> climb 16 floors and defeat the Ashen Warden. If your HP hits 0, the run ends.</p>
      <p><b>Combat:</b> each turn you draw 5 cards and gain 3 Energy. Click a card to play it;
      cards that target ask you to click an enemy. The badge above an enemy is its
      <b>intent</b> — exactly what it will do after your turn. Block absorbs damage first
      and normally fades at the start of your turn.</p>
      <p><b>Statuses:</b> Vulnerable takes +50% attack damage. Weak deals −25%. Poison ticks
      down each turn. Strength adds to every hit; Dexterity adds to every Block.</p>
      <p><b>Drafting:</b> after each fight, add 1 of 3 cards (or skip — a lean deck draws its
      best cards more often). Elites and treasure grant relics. Rest sites heal or upgrade.
      Shops sell cards and remove the ones you regret.</p>
      <p><b>Keys:</b> 1–9 play a card · E / Space end turn · D deck · Esc close.</p>
      <button class="big-btn" data-action="closeOverlay">Close</button>
    </div>
  </div>`;
}
