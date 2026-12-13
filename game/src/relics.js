// Relics (passive run-long bonuses) and potions (one-shot combat drinks).

export const RELICS = {
  emberHeart: { id: 'emberHeart', name: 'Ember Heart', icon: 'heart',
    text: 'Heal 6 HP after each combat.', price: 150 },
  warDrum: { id: 'warDrum', name: 'War Drum', icon: 'drum',
    text: 'Start each combat with 1 Strength.', price: 170 },
  kiteShield: { id: 'kiteShield', name: 'Kite Shield', icon: 'shield',
    text: 'Start each combat with 8 Block.', price: 160 },
  lanternOil: { id: 'lanternOil', name: 'Lantern Oil', icon: 'flame',
    text: 'Draw 1 extra card on the first turn of each combat.', price: 180 },
  bloodVial: { id: 'bloodVial', name: 'Blood Vial', icon: 'vial',
    text: 'At the start of each combat, heal 2 HP.', price: 130 },
  thornCrown: { id: 'thornCrown', name: 'Thorn Crown', icon: 'crown',
    text: 'Whenever you take attack damage, deal 3 damage back.', price: 190 },
  goldenIdol: { id: 'goldenIdol', name: 'Golden Idol', icon: 'idol',
    text: 'Enemies drop 25% more gold.', price: 175 },
  whetstone: { id: 'whetstone', name: 'Whetstone', icon: 'stone',
    text: 'Upgrade 2 random cards in your deck.', price: 0 },
  anchorCharm: { id: 'anchorCharm', name: 'Anchor Charm', icon: 'anchor',
    text: 'Gain 1 extra Energy on the first turn of each combat.', price: 200 },
  silkGloves: { id: 'silkGloves', name: 'Silk Gloves', icon: 'glove',
    text: 'Start each combat with 1 Dexterity.', price: 165 },
  cursedBell: { id: 'cursedBell', name: 'Cursed Bell', icon: 'bell',
    text: 'Gain 10 max HP. Start each combat with a Wound in your draw pile.', price: 0 },
  phoenixFeather: { id: 'phoenixFeather', name: 'Phoenix Feather', icon: 'feather',
    text: 'The first time you would die, heal to 50% HP instead.', price: 0 },
};

export const POTIONS = {
  firePotion: { id: 'firePotion', name: 'Fire Potion', icon: 'flame', target: 'enemy',
    text: 'Deal 20 damage.', price: 50 },
  blockPotion: { id: 'blockPotion', name: 'Block Potion', icon: 'shield', target: 'self',
    text: 'Gain 12 Block.', price: 45 },
  strengthPotion: { id: 'strengthPotion', name: 'Strength Potion', icon: 'sword', target: 'self',
    text: 'Gain 2 Strength.', price: 55 },
  energyPotion: { id: 'energyPotion', name: 'Energy Potion', icon: 'bolt', target: 'self',
    text: 'Gain 2 Energy.', price: 55 },
  swiftPotion: { id: 'swiftPotion', name: 'Swift Potion', icon: 'wind', target: 'self',
    text: 'Draw 3 cards.', price: 50 },
  poisonPotion: { id: 'poisonPotion', name: 'Poison Potion', icon: 'vial', target: 'enemy',
    text: 'Apply 8 Poison.', price: 50 },
  regenPotion: { id: 'regenPotion', name: 'Regen Potion', icon: 'leaf', target: 'self',
    text: 'Heal 10 HP.', price: 60 },
};

export const RELIC_POOL = Object.keys(RELICS);
export const POTION_POOL = Object.keys(POTIONS);
