// Starfall Skirmish — Madame Vex's brain.
// She plans a whole turn as a list of small steps (play this, attack that)
// and main.js performs them one at a time so the player can follow along.
// Novice Vex plays loose and trades badly; Master Vex hunts lethal,
// protects her Guard wall and holds her burn for the finish.

import { cardById } from "./cards.js";
import { canPlay, legalAttackTargets, other } from "./state.js";

const BOARD_VALUE = (c) => c.atk * 1.4 + c.hp + (c.keyword === "guard" ? 2.5 : 0)
  + (c.keyword === "swift" ? 1.2 : 0) + (c.keyword === "venom" ? 1 : 0);

// Score a card she could play right now; higher plays first.
function playScore(state, card, difficulty) {
  const def = cardById(card.defId);
  const foe = state.foe;
  const player = state.player;
  if (card.kind === "creature") {
    let score = BOARD_VALUE(card) + card.cost;
    if (def.onPlay === "draw") score += 2;
    if (def.onPlay === "burn" && player.hp <= 9) score += 6;
    if (def.onPlay === "heal" && foe.hp > foe.maxHp - 3) score -= 3;
    return score;
  }
  switch (def.effect) {
    case "bolt": {
      // Lethal burn first; otherwise remove the scariest creature it kills.
      if (player.hp <= def.amount) return 100;
      const killable = player.board.filter((c) => c.hp <= def.amount);
      if (killable.length === 0) return difficulty === "master" ? -5 : 1;
      return 6 + Math.max(...killable.map(BOARD_VALUE));
    }
    case "wave": {
      const hits = player.board.filter((c) => c.hp <= def.amount).length;
      return player.board.length >= 2 ? 4 + hits * 4 : -2;
    }
    case "mend":
      return foe.hp <= foe.maxHp - def.amount ? 7 : -4;
    case "draw":
      return foe.hand.length <= 5 ? 5 : 0;
    case "buff": {
      if (foe.board.length === 0) return -10;
      const ready = foe.board.some((c) => c.ready);
      return ready ? 6 : 3;
    }
    default:
      return 0;
  }
}

// Pick a spell target the way Vex would: face for lethal, else best trade.
function spellTarget(state, card) {
  const def = cardById(card.defId);
  if (def.effect === "bolt") {
    if (state.player.hp <= def.amount) return { hero: "player" };
    const killable = state.player.board
      .filter((c) => c.hp <= def.amount)
      .sort((a, b) => BOARD_VALUE(b) - BOARD_VALUE(a));
    if (killable.length > 0) return { uid: killable[0].uid };
    const biggest = [...state.player.board].sort((a, b) => BOARD_VALUE(b) - BOARD_VALUE(a))[0];
    return biggest ? { uid: biggest.uid } : { hero: "player" };
  }
  if (def.effect === "buff") {
    const best = [...state.foe.board].sort((a, b) => BOARD_VALUE(b) - BOARD_VALUE(a))[0];
    return best ? { uid: best.uid } : null;
  }
  return null;
}

// Where should this attacker go? Returns a target or null to hold back.
function attackChoice(state, attacker, difficulty) {
  const legal = legalAttackTargets(state, "foe");
  const faceDamage = attacker.atk + (attacker.keyword === "venom" ? 2 : 0);
  if (legal.hero && state.player.hp <= faceDamage) return { hero: true };
  // Favourable trades: kill something worth more than we lose.
  let best = null;
  let bestGain = difficulty === "novice" ? -2 : 0.5;
  for (const defender of legal.creatures) {
    const kills = attacker.atk >= defender.hp;
    const dies = defender.atk >= attacker.hp;
    let gain = (kills ? BOARD_VALUE(defender) : 0) - (dies ? BOARD_VALUE(attacker) : 0);
    if (!kills && defender.keyword === "guard") gain += 1; // soften the wall
    if (difficulty === "master" && defender.keyword === "guard") gain += 2;
    if (gain > bestGain) { bestGain = gain; best = { uid: defender.uid }; }
  }
  if (best) return best;
  if (legal.hero) return { hero: true };
  // Only a Guard stands: hit it rather than waste the attack.
  if (legal.creatures.length > 0 && attacker.atk >= 3) {
    return { uid: legal.creatures[0].uid };
  }
  return null;
}

// One decision at a time, so the view can animate between her moves.
// Returns { kind: "play" | "attack" | "done", ... }.
export function nextAiMove(state) {
  const difficulty = state.difficulty;
  const foe = state.foe;

  // 1. Play the best affordable card, if it is worth playing.
  const playable = foe.hand
    .filter((card) => canPlay(state, "foe", card))
    .map((card) => ({ card, score: playScore(state, card, difficulty) }))
    .sort((a, b) => b.score - a.score);
  const threshold = difficulty === "novice" ? -1 : 1.5;
  if (playable.length > 0 && playable[0].score > threshold) {
    const { card } = playable[0];
    // Novice Vex sometimes just plays the first thing she can afford.
    const pick = difficulty === "novice" && state.rng() < 0.35
      ? playable[playable.length - 1].card
      : card;
    return { kind: "play", uid: pick.uid, target: spellTarget(state, pick) };
  }

  // 2. Attack with every ready creature, biggest first.
  const ready = foe.board.filter((c) => c.ready).sort((a, b) => b.atk - a.atk);
  for (const attacker of ready) {
    const target = attackChoice(state, attacker, difficulty);
    if (target) return { kind: "attack", uid: attacker.uid, target };
    attacker.ready = false; // she decides to hold this one back
  }

  // 3. Nothing left worth doing.
  return { kind: "done" };
}

// A one-line read of her intentions, shown in the log for flavour.
export function vexTaunt(state) {
  const lines = [
    "Vex winds her key and smiles.",
    "“Tick, tock, little duelist.”",
    "Vex fans her cards like clock hands.",
    "“The lanterns always go out in order.”",
    "Vex hums a waltz in three-four time.",
  ];
  return lines[Math.floor(state.rng() * lines.length)];
}

export { other as _otherSide };
