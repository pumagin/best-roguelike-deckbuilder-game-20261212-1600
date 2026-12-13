// Boot + input wiring: clicks, keyboard, targeting, floating combat text, screen flow.

import { cardDef } from './cards.js';
import { RELICS, POTIONS } from './relics.js';
import {
  newRun, startClimb, enterNode, combatFinished, claimRewardGold, takeRewardCard,
  gainRelic, gainPotion, leaveRoom, restHeal,
} from './run.js';
import { playCard, endPlayerTurn, usePotion, canPlay } from './combat.js';
import { renderApp } from './render.js';
import { stageShot } from './shots.js';
import { sfx, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = params.get('seed') || String(Math.floor(Math.random() * 900000) + 100000);

let run = newRun(seed);
const ui = {
  showDeck: false,
  showHelp: false,
  muted: false,
  selectedUid: null,
  targeting: false,
  armedPotion: null,
  restMode: null,
  shopMode: null,
  eventResult: null,
  message: '',
};

if (params.get('shot')) stageShot(run, params.get('shot'));

const app = document.getElementById('app');

function render() {
  app.innerHTML = renderApp(run, ui);
  drainEvents();
}

function floatText(anchorSelector, text, cls = '') {
  const layer = document.getElementById('fx-layer');
  const anchor = anchorSelector ? document.querySelector(anchorSelector) : null;
  const el = document.createElement('div');
  el.className = `float-text ${cls}`;
  el.textContent = text;
  if (anchor) {
    const r = anchor.getBoundingClientRect();
    el.style.left = `${r.left + r.width / 2 + (Math.random() * 36 - 18)}px`;
    el.style.top = `${r.top + r.height * 0.32}px`;
  } else {
    el.style.left = '50%';
    el.style.top = '38%';
  }
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

function drainEvents() {
  if (!run.combat) return;
  const events = run.combat.events.splice(0);
  for (const ev of events) {
    if (ev.kind === 'damage') {
      const sel = ev.who === 'player' ? '.hero-side' : `.enemy[data-uid="${ev.who}"]`;
      if (ev.amount > 0) floatText(sel, `-${ev.amount}`);
      else if (ev.blocked > 0) floatText(sel, `Blocked ${ev.blocked}`, 'blocked');
      const el = document.querySelector(sel);
      if (el && ev.amount > 0) {
        el.classList.remove('shake');
        void el.offsetWidth;
        el.classList.add('shake');
      }
      if (ev.who === 'player' && ev.amount > 0) sfx.hurt();
      else if (ev.amount > 0) sfx.hit();
    } else if (ev.kind === 'poison') {
      floatText(`.enemy[data-uid="${ev.who}"]`, `-${ev.amount} poison`, 'poison');
    } else if (ev.kind === 'block' && ev.amount > 0) {
      floatText('.hero-side', `+${ev.amount} Block`, 'blocked');
      sfx.block();
    } else if (ev.kind === 'heal' && ev.amount > 0) {
      floatText('.hero-side', `+${ev.amount} HP`, 'heal');
    } else if (ev.kind === 'death') {
      sfx.death();
    } else if (ev.kind === 'playCard') {
      sfx.playCard();
    } else if (ev.kind === 'potion') {
      sfx.potion();
    } else if (ev.kind === 'phoenix') {
      floatText('.hero-side', 'Phoenix Feather!', 'heal');
    }
  }
}

function afterCombatAction() {
  ui.selectedUid = null;
  ui.targeting = false;
  ui.armedPotion = null;
  render();
  if (run.combat && run.combat.over) {
    setTimeout(() => {
      combatFinished(run);
      if (run.screen === 'victory') sfx.victory();
      if (run.screen === 'defeat') sfx.defeat();
      render();
    }, 750);
  }
}

function tryPlayCard(instance) {
  const combat = run.combat;
  if (!combat || !canPlay(combat, instance)) return;
  const def = cardDef(instance);
  const living = combat.enemies.filter((e) => e.alive);
  if (def.target === 'enemy' && living.length > 1) {
    ui.selectedUid = instance.uid;
    ui.targeting = true;
    ui.armedPotion = null;
    render();
    return;
  }
  run.stats.cardsPlayed += 1;
  playCard(run, combat, instance, living[0] ? living[0].uid : null, run.rng);
  afterCombatAction();
}

const actions = {
  start() { sfx.click(); startClimb(run); render(); },
  restart() {
    run = newRun(String(Math.floor(Math.random() * 900000) + 100000));
    Object.assign(ui, { restMode: null, shopMode: null, eventResult: null, message: '' });
    startClimb(run);
    render();
  },
  node(el) {
    enterNode(run, el.dataset.id);
    ui.message = '';
    ui.eventResult = null;
    sfx.click();
    render();
  },
  card(el) {
    const combat = run.combat;
    if (!combat) return;
    const instance = combat.hand.find((c) => c.uid === Number(el.dataset.uid));
    if (instance) tryPlayCard(instance);
  },
  enemy(el) {
    const combat = run.combat;
    if (!combat) return;
    const targetUid = Number(el.dataset.uid);
    if (ui.armedPotion !== null) {
      const potionId = run.potions[ui.armedPotion];
      if (potionId && usePotion(run, combat, potionId, targetUid, run.rng)) {
        run.potions[ui.armedPotion] = null;
      }
      afterCombatAction();
      return;
    }
    if (ui.targeting && ui.selectedUid !== null) {
      const instance = combat.hand.find((c) => c.uid === ui.selectedUid);
      if (instance) {
        run.stats.cardsPlayed += 1;
        playCard(run, combat, instance, targetUid, run.rng);
      }
      afterCombatAction();
    }
  },
  potion(el) {
    const index = Number(el.dataset.index);
    const potionId = run.potions[index];
    if (!potionId) return;
    if (run.screen !== 'combat') {
      ui.message = 'Potions are for combat.';
      render();
      return;
    }
    if (POTIONS[potionId].target === 'enemy' && run.combat.enemies.filter((e) => e.alive).length > 1) {
      ui.armedPotion = ui.armedPotion === index ? null : index;
      ui.targeting = ui.armedPotion !== null;
      ui.selectedUid = null;
      render();
      return;
    }
    const target = run.combat.enemies.find((e) => e.alive);
    if (usePotion(run, run.combat, potionId, target ? target.uid : null, run.rng)) {
      run.potions[index] = null;
    }
    afterCombatAction();
  },
  endTurn() {
    if (!run.combat || run.combat.over) return;
    endPlayerTurn(run, run.combat, run.rng);
    afterCombatAction();
  },
  rewardGold() { claimRewardGold(run); sfx.gold(); render(); },
  rewardPotion() {
    if (gainPotion(run, run.reward.potion)) run.reward.potion = null;
    else ui.message = 'Your potion belt is full.';
    render();
  },
  rewardRelic() {
    gainRelic(run, run.reward.relic);
    run.reward.relic = null;
    sfx.gold();
    render();
  },
  rewardCard(el) { takeRewardCard(run, el.dataset.card); sfx.click(); render(); },
  skipCard() { run.reward.cardTaken = true; render(); },
  leave() {
    leaveRoom(run);
    ui.restMode = null;
    ui.shopMode = null;
    ui.eventResult = null;
    ui.message = '';
    render();
  },
  restHeal() { restHeal(run); leaveRoom(run); render(); },
  restSmith() { ui.restMode = 'upgrade'; render(); },
  restBack() { ui.restMode = null; render(); },
  upgradeCard(el) {
    const instance = run.deck.find((c) => c.uid === Number(el.dataset.uid));
    if (instance) instance.upgraded = true;
    ui.restMode = null;
    leaveRoom(run);
    sfx.gold();
    render();
  },
  buyCard(el) {
    const item = run.shop.cards[Number(el.dataset.index)];
    if (!item || item.sold) return;
    if (run.gold < item.price) { ui.message = 'Not enough gold.'; render(); return; }
    run.gold -= item.price;
    item.sold = true;
    run.deck.push({ uid: Date.now() + Math.random(), id: item.id, upgraded: false, rampageBonus: 0 });
    ui.message = '';
    sfx.gold();
    render();
  },
  buyRelic(el) {
    const item = run.shop.relics[Number(el.dataset.index)];
    if (!item || item.sold) return;
    if (run.gold < item.price) { ui.message = 'Not enough gold.'; render(); return; }
    run.gold -= item.price;
    item.sold = true;
    gainRelic(run, item.id);
    ui.message = '';
    sfx.gold();
    render();
  },
  buyPotion(el) {
    const item = run.shop.potions[Number(el.dataset.index)];
    if (!item || item.sold) return;
    if (run.gold < item.price) { ui.message = 'Not enough gold.'; render(); return; }
    if (!gainPotion(run, item.id)) { ui.message = 'Your potion belt is full.'; render(); return; }
    run.gold -= item.price;
    item.sold = true;
    ui.message = '';
    sfx.gold();
    render();
  },
  shopRemove() {
    if (run.gold < run.shop.removePrice) { ui.message = 'Not enough gold.'; render(); return; }
    ui.shopMode = 'remove';
    render();
  },
  shopBack() { ui.shopMode = null; render(); },
  removeCard(el) {
    const index = run.deck.findIndex((c) => c.uid === Number(el.dataset.uid));
    if (index >= 0) {
      run.deck.splice(index, 1);
      run.gold -= run.shop.removePrice;
      run.shop.removed = true;
    }
    ui.shopMode = null;
    render();
  },
  eventChoice(el) {
    const choice = run.event.choices[Number(el.dataset.index)];
    ui.eventResult = choice.apply(run);
    sfx.click();
    render();
  },
  deck() { ui.showDeck = true; render(); },
  help() { ui.showHelp = true; render(); },
  closeOverlay(el, event) {
    if (event.target.closest('.overlay-box') && !event.target.closest('button')) return;
    ui.showDeck = false;
    ui.showHelp = false;
    render();
  },
  mute() {
    ui.muted = !ui.muted;
    setMuted(ui.muted);
    render();
  },
  none() {},
};

app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) {
    if (ui.targeting) {
      ui.targeting = false;
      ui.selectedUid = null;
      ui.armedPotion = null;
      render();
    }
    return;
  }
  const handler = actions[el.dataset.action];
  if (handler) handler(el, event);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    ui.showDeck = false;
    ui.showHelp = false;
    ui.targeting = false;
    ui.selectedUid = null;
    ui.armedPotion = null;
    render();
    return;
  }
  if (event.key.toLowerCase() === 'd') { ui.showDeck = !ui.showDeck; render(); return; }
  if (run.screen !== 'combat' || ui.showDeck || ui.showHelp) return;
  if (event.key.toLowerCase() === 'e' || event.key === ' ') {
    event.preventDefault();
    actions.endTurn();
    return;
  }
  const n = Number(event.key);
  if (n >= 1 && n <= 9 && run.combat && run.combat.hand[n - 1]) {
    tryPlayCard(run.combat.hand[n - 1]);
  }
});

render();
