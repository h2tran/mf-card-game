// Starfall Skirmish — game state and the rules engine.
// Pure logic: no DOM here. main.js renders the state and feeds it moves;
// ai.js asks this module what is legal before choosing. Every mutation
// appends to state.events so the view can animate what just happened.

import { buildDeck, cardById, makeInstance, seededRng } from "./cards.js";

export const BOARD_LIMIT = 4;
export const HAND_LIMIT = 7;
export const MAX_CRYSTALS = 6;
export const HERO_HP = 30;

export const DIFFICULTY = {
  novice: { foeHp: 26, foeHand: 4, label: "Novice" },
  adept: { foeHp: 30, foeHand: 5, label: "Adept" },
  master: { foeHp: 34, foeHand: 6, label: "Master" },
};

function makeHero(name, hp) {
  return {
    name, hp, maxHp: hp, crystals: 0, maxCrystals: 0,
    deck: [], hand: [], board: [], fatigue: 0,
  };
}

export function newGame({ seed = 1, difficulty = "adept" } = {}) {
  const rng = seededRng(seed);
  const diff = DIFFICULTY[difficulty] ?? DIFFICULTY.adept;
  const state = {
    rng,
    difficulty,
    round: 1,
    turn: "player", // "player" | "foe"
    phase: "playing", // "playing" | "won" | "lost"
    player: makeHero("You", HERO_HP),
    foe: makeHero("Madame Vex", diff.foeHp),
    log: [],
    events: [],
    stats: { cardsPlayed: 0, damageDealt: 0, creaturesLost: 0 },
  };
  state.player.deck = buildDeck(rng);
  state.foe.deck = buildDeck(rng);
  for (let i = 0; i < 5; i++) drawCard(state, "player", true);
  for (let i = 0; i < diff.foeHand; i++) drawCard(state, "foe", true);
  beginTurn(state, "player", true);
  log(state, "The duel begins. Your move, duelist.");
  return state;
}

export const other = (side) => (side === "player" ? "foe" : "player");
export const heroOf = (state, side) => state[side];

function log(state, text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 6);
}
export { log as pushLog };

function emit(state, event) {
  state.events.push(event);
}

export function drawCard(state, side, opening = false) {
  const hero = heroOf(state, side);
  if (hero.deck.length === 0) {
    hero.fatigue += 1;
    damageHero(state, side, hero.fatigue, "fatigue");
    log(state, `${hero.name} has no cards left — fatigue bites for ${hero.fatigue}.`);
    return null;
  }
  const card = hero.deck.pop();
  if (hero.hand.length >= HAND_LIMIT) {
    log(state, `${hero.name}'s hand is full; ${card.name} burns away.`);
    return null;
  }
  hero.hand.push(card);
  if (!opening) emit(state, { type: "draw", side, uid: card.uid });
  return card;
}

export function beginTurn(state, side, skipDraw = false) {
  const hero = heroOf(state, side);
  state.turn = side;
  hero.maxCrystals = Math.min(MAX_CRYSTALS, hero.maxCrystals + 1);
  hero.crystals = hero.maxCrystals;
  for (const creature of hero.board) creature.ready = true;
  if (!skipDraw) drawCard(state, side);
  emit(state, { type: "turn", side });
}

export function endTurn(state) {
  if (state.phase !== "playing") return;
  const next = other(state.turn);
  if (next === "player") state.round += 1;
  log(state, next === "player" ? `Round ${state.round} — your turn.` : "Madame Vex takes her turn…");
  // Neither duelist draws on their very first turn: the opening hands are
  // the whole of round one, so going second is not a free card.
  beginTurn(state, next, next === "foe" && state.round === 1);
}

// ---- legality -------------------------------------------------------------

export function canPlay(state, side, card) {
  if (state.phase !== "playing" || state.turn !== side) return false;
  const hero = heroOf(state, side);
  if (card.cost > hero.crystals) return false;
  if (card.kind === "creature" && hero.board.length >= BOARD_LIMIT) return false;
  const def = cardById(card.defId);
  if (def.target === "friendly" && hero.board.length === 0) return false;
  return true;
}

export function needsTarget(card) {
  const def = cardById(card.defId);
  return def.kind === "spell" && (def.target === "any" || def.target === "friendly");
}

// Creatures the given side may attack right now, honouring Guard.
export function legalAttackTargets(state, side) {
  const enemy = heroOf(state, other(side));
  const guards = enemy.board.filter((c) => c.keyword === "guard");
  if (guards.length > 0) return { creatures: guards, hero: false };
  return { creatures: [...enemy.board], hero: true };
}

// ---- playing cards --------------------------------------------------------

export function playCard(state, side, uid, target = null) {
  const hero = heroOf(state, side);
  const index = hero.hand.findIndex((c) => c.uid === uid);
  if (index < 0) return false;
  const card = hero.hand[index];
  if (!canPlay(state, side, card)) return false;
  const def = cardById(card.defId);
  hero.hand.splice(index, 1);
  hero.crystals -= card.cost;
  if (side === "player") state.stats.cardsPlayed += 1;

  if (card.kind === "creature") {
    card.ready = card.keyword === "swift";
    card.justPlayed = true;
    hero.board.push(card);
    log(state, `${hero.name} summons ${card.name} (${card.atk}/${card.hp}).`);
    emit(state, { type: "summon", side, uid: card.uid });
    applyArrival(state, side, card, def);
  } else {
    log(state, `${hero.name} casts ${card.name}.`);
    emit(state, { type: "spell", side, uid: card.uid, name: card.name });
    applySpell(state, side, def, target);
  }
  sweepDead(state);
  checkEnd(state);
  return true;
}

function applyArrival(state, side, card, def) {
  const hero = heroOf(state, side);
  switch (def.onPlay) {
    case "draw":
      drawCard(state, side);
      break;
    case "heal":
      healHero(state, side, 2);
      break;
    case "burn":
      damageHero(state, other(side), 2, card.name);
      break;
    case "energy":
      hero.crystals = Math.min(MAX_CRYSTALS + 2, hero.crystals + 1);
      emit(state, { type: "floater", side, text: "+1 crystal", kind: "info" });
      break;
  }
}

function applySpell(state, side, def, target) {
  const hero = heroOf(state, side);
  switch (def.effect) {
    case "bolt":
      if (target?.hero) damageHero(state, target.hero, def.amount, def.name);
      else if (target?.uid) damageCreature(state, target.uid, def.amount, def.name);
      break;
    case "mend":
      healHero(state, side, def.amount);
      break;
    case "draw":
      for (let i = 0; i < def.amount; i++) drawCard(state, side);
      break;
    case "wave":
      for (const creature of [...heroOf(state, other(side)).board]) {
        damageCreature(state, creature.uid, def.amount, def.name);
      }
      break;
    case "buff": {
      const creature = hero.board.find((c) => c.uid === target?.uid);
      if (creature) {
        const hpGain = def.id === "grove-blessing" ? 3 : 2;
        creature.atk += def.amount;
        creature.hp += hpGain;
        creature.maxHp += hpGain;
        emit(state, { type: "floater", uid: creature.uid, text: `+${def.amount}/+${hpGain}`, kind: "heal" });
        log(state, `${creature.name} swells to ${creature.atk}/${creature.hp}.`);
      }
      break;
    }
  }
}

// ---- combat ---------------------------------------------------------------

export function attack(state, side, attackerUid, target) {
  const hero = heroOf(state, side);
  const enemy = heroOf(state, other(side));
  const attacker = hero.board.find((c) => c.uid === attackerUid);
  if (!attacker || !attacker.ready || state.turn !== side || state.phase !== "playing") return false;
  const legal = legalAttackTargets(state, side);
  if (target.hero && !legal.hero) return false;
  if (!target.hero && !legal.creatures.some((c) => c.uid === target.uid)) return false;
  attacker.ready = false;
  emit(state, { type: "attack", side, uid: attacker.uid, target });

  if (target.hero) {
    const bonus = attacker.keyword === "venom" ? 2 : 0;
    log(state, `${attacker.name} strikes ${enemy.name} for ${attacker.atk + bonus}.`);
    damageHero(state, other(side), attacker.atk + bonus, attacker.name);
  } else {
    const defender = enemy.board.find((c) => c.uid === target.uid);
    if (!defender || !legal.creatures.includes(defender)) return false;
    log(state, `${attacker.name} (${attacker.atk}/${attacker.hp}) trades with ${defender.name} (${defender.atk}/${defender.hp}).`);
    damageCreature(state, defender.uid, attacker.atk, attacker.name);
    damageCreature(state, attacker.uid, defender.atk, defender.name);
  }
  sweepDead(state);
  checkEnd(state);
  return true;
}

// ---- damage, healing, death ------------------------------------------------

export function damageHero(state, side, amount, source) {
  if (amount <= 0) return;
  const hero = heroOf(state, side);
  hero.hp -= amount;
  if (side === "foe") state.stats.damageDealt += amount;
  emit(state, { type: "hero-damage", side, amount, source });
  checkEnd(state);
}

export function healHero(state, side, amount) {
  const hero = heroOf(state, side);
  const healed = Math.min(amount, hero.maxHp - hero.hp);
  hero.hp += healed;
  if (healed > 0) emit(state, { type: "hero-heal", side, amount: healed });
}

export function damageCreature(state, uid, amount, source) {
  if (amount <= 0) return;
  for (const side of ["player", "foe"]) {
    const creature = heroOf(state, side).board.find((c) => c.uid === uid);
    if (creature) {
      creature.hp -= amount;
      emit(state, { type: "creature-damage", side, uid, amount, source });
      return;
    }
  }
}

function sweepDead(state) {
  for (const side of ["player", "foe"]) {
    const hero = heroOf(state, side);
    const dead = hero.board.filter((c) => c.hp <= 0);
    for (const creature of dead) {
      log(state, `${creature.name} is destroyed.`);
      emit(state, { type: "death", side, uid: creature.uid });
      if (side === "player") state.stats.creaturesLost += 1;
    }
    hero.board = hero.board.filter((c) => c.hp > 0);
  }
}

function checkEnd(state) {
  if (state.phase !== "playing") return;
  if (state.foe.hp <= 0) {
    state.phase = "won";
    log(state, "Madame Vex's last lantern goes out. Victory!");
    emit(state, { type: "end", result: "won" });
  } else if (state.player.hp <= 0) {
    state.phase = "lost";
    log(state, "Your lanterns gutter and die…");
    emit(state, { type: "end", result: "lost" });
  }
}

// ---- staged scenes for screenshots (also handy for demos) ------------------

export function stageScene(state, scene) {
  const put = (side, defId, { atk, hp, ready = true } = {}) => {
    const card = makeInstance(defId);
    if (atk !== undefined) card.atk = atk;
    if (hp !== undefined) { card.hp = hp; card.maxHp = Math.max(card.maxHp, hp); }
    card.ready = ready;
    heroOf(state, side).board.push(card);
    return card;
  };
  const hold = (side, defIds) => {
    heroOf(state, side).hand = defIds.map((id) => makeInstance(id));
  };

  if (scene === "battle" || scene === "late" || scene === "victory" || scene === "defeat") {
    state.round = scene === "battle" ? 4 : 8;
    state.player.maxCrystals = scene === "battle" ? 4 : 6;
    state.player.crystals = scene === "battle" ? 3 : 4;
    state.foe.maxCrystals = state.player.maxCrystals;
    state.foe.crystals = 1;
    state.player.hp = scene === "battle" ? 24 : 13;
    state.foe.hp = scene === "battle" ? 21 : 9;
    state.player.board = [];
    state.foe.board = [];
    put("foe", "reef-guardian", { hp: 4 });
    put("foe", "cinder-hound", {});
    if (scene === "battle") put("foe", "thorn-cub", { hp: 2 });
    if (scene !== "battle") put("foe", "comet-rider", { hp: 2 });
    put("player", "briar-warden", { hp: 5 });
    put("player", "star-squire", {});
    if (scene === "battle") put("player", "tide-sprite", {});
    if (scene !== "battle") put("player", "ash-phoenix", { hp: 3 });
    hold("player", scene === "battle"
      ? ["ember-imp", "spark-volley", "moon-oracle", "healing-rain", "comet-rider"]
      : ["nova-flare", "ember-imp", "star-chart", "lantern-golem"]);
    hold("foe", ["thorn-cub", "star-chart", "mist-serpent", "ember-surge"]);
    state.player.deck = state.player.deck.slice(0, scene === "battle" ? 17 : 9);
    state.foe.deck = state.foe.deck.slice(0, scene === "battle" ? 16 : 8);
    state.log = scene === "battle"
      ? ["Your turn — 3 crystals to spend.", "Madame Vex summons Cinder Hound (3/2).", "Briar Warden holds the hedge."]
      : ["Vex is reeling — finish her!", "Ash Phoenix strikes Madame Vex for 7.", "Tidal Crash washes over your row."];
    state.stats = { cardsPlayed: scene === "battle" ? 6 : 14, damageDealt: 30 - state.foe.hp, creaturesLost: 2 };
  }
  if (scene === "victory") {
    state.foe.hp = 0;
    state.phase = "won";
  }
  if (scene === "defeat") {
    state.player.hp = 0;
    state.phase = "lost";
  }
  return state;
}
