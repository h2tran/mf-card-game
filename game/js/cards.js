// Starfall Skirmish — the four suits, the card pool and deck building.
// Every card is an original design: a cost in crystals, a suit that sets its
// colours and icon, and either a creature body (attack / health / keyword)
// or a spell effect resolved by the rules engine in state.js.

export const SUITS = {
  ember: { label: "Ember", motto: "Strike first, burn bright" },
  tide: { label: "Tide", motto: "Bend, mend, overwhelm" },
  thorn: { label: "Thorn", motto: "Guard the grove" },
  star: { label: "Star", motto: "Fate favours the prepared" },
};

// keyword: swift = may attack the turn it is played
//          guard = enemies must attack this creature first
//          venom = +2 damage when it hits a hero
// onPlay:  draw | heal | burn | energy | splash (see state.js)
export const CARD_POOL = [
  { id: "ember-imp", name: "Ember Imp", suit: "ember", kind: "creature", cost: 1, atk: 2, hp: 1, keyword: "swift", text: "<b>Swift.</b> A spark with opinions." },
  { id: "cinder-hound", name: "Cinder Hound", suit: "ember", kind: "creature", cost: 2, atk: 3, hp: 2, text: "It fetches firewood. Burning." },
  { id: "ash-phoenix", name: "Ash Phoenix", suit: "ember", kind: "creature", cost: 6, atk: 7, hp: 5, keyword: "swift", onPlay: "burn", text: "<b>Swift.</b> Arrival: deal 2 to the enemy hero." },
  { id: "spark-volley", name: "Spark Volley", suit: "ember", kind: "spell", cost: 2, effect: "bolt", amount: 3, target: "any", text: "Deal <b>3 damage</b> to any target." },
  { id: "ember-surge", name: "Ember Surge", suit: "ember", kind: "spell", cost: 3, effect: "buff", amount: 3, target: "friendly", text: "Give a friendly creature <b>+3 / +2</b>." },

  { id: "tide-sprite", name: "Tide Sprite", suit: "tide", kind: "creature", cost: 1, atk: 1, hp: 3, onPlay: "heal", text: "Arrival: restore <b>2 HP</b> to your hero." },
  { id: "reef-guardian", name: "Reef Guardian", suit: "tide", kind: "creature", cost: 3, atk: 2, hp: 6, keyword: "guard", text: "<b>Guard.</b> The reef does not move." },
  { id: "mist-serpent", name: "Mist Serpent", suit: "tide", kind: "creature", cost: 3, atk: 4, hp: 3, keyword: "venom", text: "<b>Venom.</b> +2 damage to heroes." },
  { id: "healing-rain", name: "Healing Rain", suit: "tide", kind: "spell", cost: 2, effect: "mend", amount: 6, target: "none", text: "Restore <b>6 HP</b> to your hero." },
  { id: "tidal-crash", name: "Tidal Crash", suit: "tide", kind: "spell", cost: 4, effect: "wave", amount: 2, target: "none", text: "Deal <b>2 damage</b> to all enemy creatures." },

  { id: "thorn-cub", name: "Thorn Cub", suit: "thorn", kind: "creature", cost: 2, atk: 2, hp: 3, keyword: "venom", text: "<b>Venom.</b> Small paws, sharp lessons." },
  { id: "briar-warden", name: "Briar Warden", suit: "thorn", kind: "creature", cost: 4, atk: 4, hp: 6, keyword: "guard", text: "<b>Guard.</b> None pass the hedge." },
  { id: "lantern-golem", name: "Lantern Golem", suit: "thorn", kind: "creature", cost: 5, atk: 5, hp: 8, keyword: "guard", text: "<b>Guard.</b> It lights the way, then blocks it." },
  { id: "grove-blessing", name: "Grove Blessing", suit: "thorn", kind: "spell", cost: 1, effect: "buff", amount: 1, target: "friendly", text: "Give a friendly creature <b>+1 / +3</b>." },

  { id: "star-squire", name: "Star Squire", suit: "star", kind: "creature", cost: 2, atk: 2, hp: 2, onPlay: "draw", text: "Arrival: <b>draw a card</b>." },
  { id: "moon-oracle", name: "Moon Oracle", suit: "star", kind: "creature", cost: 3, atk: 2, hp: 4, onPlay: "energy", text: "Arrival: gain <b>1 crystal</b> this turn." },
  { id: "comet-rider", name: "Comet Rider", suit: "star", kind: "creature", cost: 4, atk: 5, hp: 3, keyword: "swift", text: "<b>Swift.</b> Late, but gloriously so." },
  { id: "star-chart", name: "Star Chart", suit: "star", kind: "spell", cost: 1, effect: "draw", amount: 2, target: "none", text: "<b>Draw 2 cards.</b>" },
  { id: "nova-flare", name: "Nova Flare", suit: "star", kind: "spell", cost: 5, effect: "bolt", amount: 6, target: "any", text: "Deal <b>6 damage</b> to any target." },
];

export const cardById = (id) => CARD_POOL.find((c) => c.id === id);

// A 26-card dueling deck: cheap openers in pairs, finishers single.
const DECK_RECIPE = [
  ["ember-imp", 2], ["cinder-hound", 2], ["spark-volley", 2], ["ember-surge", 1],
  ["ash-phoenix", 1],
  ["tide-sprite", 2], ["reef-guardian", 2], ["mist-serpent", 1],
  ["healing-rain", 1], ["tidal-crash", 1],
  ["thorn-cub", 2], ["briar-warden", 2], ["lantern-golem", 1], ["grove-blessing", 1],
  ["star-squire", 2], ["moon-oracle", 1], ["comet-rider", 1],
  ["star-chart", 1], ["nova-flare", 1],
];

let instanceSeq = 0;

// One physical card in a hand or on the board, with mutable combat stats.
export function makeInstance(defId) {
  const def = cardById(defId);
  return {
    uid: ++instanceSeq,
    defId,
    name: def.name,
    suit: def.suit,
    kind: def.kind,
    cost: def.cost,
    atk: def.atk ?? 0,
    hp: def.hp ?? 0,
    maxHp: def.hp ?? 0,
    keyword: def.keyword ?? null,
    ready: false, // may attack this turn
    justPlayed: false,
  };
}

export function buildDeck(rng) {
  const deck = [];
  for (const [id, copies] of DECK_RECIPE) {
    for (let i = 0; i < copies; i++) deck.push(makeInstance(id));
  }
  shuffle(deck, rng);
  return deck;
}

export function shuffle(list, rng) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Deterministic RNG so ?seed= screenshots and tests replay exactly.
export function seededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
