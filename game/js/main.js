// Starfall Skirmish — input, turn flow and the animated opponent.
// The rules live in state.js, Vex's choices in ai.js, the picture in
// render.js; this file wires clicks and keys to moves and plays the
// resulting events back as floaters, shakes and sounds.

import { cardById, makeInstance } from "./cards.js";
import {
  attack, canPlay, endTurn, legalAttackTargets, needsTarget,
  newGame, playCard, pushLog, stageScene,
} from "./state.js";
import { nextAiMove, vexTaunt } from "./ai.js";
import { render, renderTitleCards } from "./render.js";
import {
  isMuted, playerPortrait, setMuted, sfx, showToast, spawnFloater,
  startSparkles, vexPortrait,
} from "./effects.js";

const stage = document.getElementById("stage");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") ?? Math.floor(Math.random() * 1e9));
const shot = params.get("shot"); // title | battle | late | victory | defeat

let difficulty = "adept";
let state = newGame({ seed, difficulty });
const ui = {
  mode: "idle", // idle | target-spell | target-attack
  selectedCardUid: null,
  selectedAttackerUid: null,
  spellTargetKind: null,
  busy: false, // true while Vex is animating her turn
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const cardEl = (uid) => stage.querySelector(`.card[data-uid="${uid}"]`);
const portraitEl = (side) => document.getElementById(side === "foe" ? "foe-portrait" : "player-portrait");

function refresh() {
  render(state, ui, handlers);
}

// Drain the rules engine's event queue into animation and sound.
function playEvents() {
  for (const event of state.events.splice(0)) {
    switch (event.type) {
      case "summon": sfx.play(); break;
      case "spell": sfx.spell(); break;
      case "draw": if (event.side === "player") sfx.draw(); break;
      case "attack": {
        sfx.attack();
        const el = cardEl(event.uid);
        if (el) {
          el.style.setProperty("--lunge", event.side === "player" ? "-36px" : "36px");
          el.classList.add("attacking");
        }
        break;
      }
      case "hero-damage": {
        sfx.hurt();
        const el = portraitEl(event.side);
        el.classList.remove("hurt"); void el.offsetWidth; el.classList.add("hurt");
        spawnFloater(stage, el, `-${event.amount}`, "dmg");
        if (event.side === "player") {
          stage.classList.remove("shaking"); void stage.offsetWidth;
          stage.classList.add("shaking");
        }
        break;
      }
      case "hero-heal":
        sfx.heal();
        spawnFloater(stage, portraitEl(event.side), `+${event.amount}`, "heal");
        break;
      case "creature-damage":
        spawnFloater(stage, cardEl(event.uid), `-${event.amount}`, "dmg");
        break;
      case "floater":
        spawnFloater(stage, event.uid ? cardEl(event.uid) : portraitEl(event.side),
          event.text, event.kind);
        break;
      case "death": sfx.death(); break;
      case "turn":
        if (event.side === "player" && state.phase === "playing") sfx.turn();
        break;
      case "end":
        setTimeout(() => showEndScreen(event.result), 900);
        break;
    }
  }
}

function afterMove() {
  refresh();
  playEvents();
}

// ---- player moves -----------------------------------------------------------

function clearSelection() {
  ui.mode = "idle";
  ui.selectedCardUid = null;
  ui.selectedAttackerUid = null;
  ui.spellTargetKind = null;
}

function tryPlayHandCard(card) {
  if (ui.busy || state.turn !== "player" || state.phase !== "playing") return;
  if (!canPlay(state, "player", card)) { sfx.denied(); return; }
  if (needsTarget(card)) {
    ui.mode = "target-spell";
    ui.selectedCardUid = card.uid;
    ui.spellTargetKind = cardById(card.defId).target === "friendly" ? "friendly" : "any";
    sfx.click();
    refresh();
    return;
  }
  clearSelection();
  if (playCard(state, "player", card.uid)) afterMove();
}

function resolveSpellTarget(target) {
  const uid = ui.selectedCardUid;
  clearSelection();
  if (uid !== null && playCard(state, "player", uid, target)) afterMove();
  else refresh();
}

const handlers = {
  onHandCard(card) {
    if (ui.mode !== "idle") { clearSelection(); refresh(); return; }
    tryPlayHandCard(card);
  },
  onBoardCreature(side, creature) {
    if (ui.busy || state.phase !== "playing") return;
    if (ui.mode === "target-spell") {
      if (ui.spellTargetKind === "any" && side === "foe") resolveSpellTarget({ uid: creature.uid });
      else if (ui.spellTargetKind === "friendly" && side === "player") resolveSpellTarget({ uid: creature.uid });
      else { clearSelection(); refresh(); }
      return;
    }
    if (ui.mode === "target-attack") {
      if (side === "foe") {
        const attackerUid = ui.selectedAttackerUid;
        clearSelection();
        if (attack(state, "player", attackerUid, { uid: creature.uid })) afterMove();
        else { sfx.denied(); refresh(); }
      } else { clearSelection(); refresh(); }
      return;
    }
    // Idle: pick up one of your ready creatures to attack with.
    if (side === "player" && state.turn === "player" && creature.ready) {
      ui.mode = "target-attack";
      ui.selectedAttackerUid = creature.uid;
      sfx.click();
      const legal = legalAttackTargets(state, "player");
      if (!legal.hero) pushLog(state, "A Guard blocks the way — deal with it first.");
      refresh();
    }
  },
  onHero(side) {
    if (ui.busy || state.phase !== "playing") return;
    if (ui.mode === "target-spell" && ui.spellTargetKind === "any" && side === "foe") {
      resolveSpellTarget({ hero: "foe" });
      return;
    }
    if (ui.mode === "target-attack" && side === "foe") {
      const attackerUid = ui.selectedAttackerUid;
      clearSelection();
      if (attack(state, "player", attackerUid, { hero: true })) afterMove();
      else { sfx.denied(); pushLog(state, "A Guard blocks the way — deal with it first."); refresh(); }
    }
  },
};

// ---- Madame Vex's animated turn ----------------------------------------------

async function runFoeTurn() {
  ui.busy = true;
  clearSelection();
  refresh();
  await sleep(750);
  pushLog(state, vexTaunt(state));
  refresh();
  let guard = 0;
  while (state.phase === "playing" && state.turn === "foe" && guard++ < 24) {
    const move = nextAiMove(state);
    if (move.kind === "done") break;
    if (move.kind === "play") playCard(state, "foe", move.uid, move.target);
    else attack(state, "foe", move.uid, move.target);
    afterMove();
    await sleep(move.kind === "attack" ? 720 : 640);
  }
  ui.busy = false;
  if (state.phase === "playing") {
    endTurn(state);
    showToast(stage, `Round ${state.round}`);
    afterMove();
  } else {
    refresh();
  }
}

function playerEndsTurn() {
  if (ui.busy || state.turn !== "player" || state.phase !== "playing") return;
  clearSelection();
  sfx.click();
  endTurn(state);
  showToast(stage, "Vex's turn");
  afterMove();
  runFoeTurn();
}

// ---- screens ------------------------------------------------------------------

function showEndScreen(result) {
  const won = result === "won";
  document.getElementById("end-title").textContent = won ? "Victory! ✦" : "Defeat…";
  document.getElementById("end-text").textContent = won
    ? "Madame Vex's last lantern sputters out. She applauds, slowly, with clockwork hands. “Again, duelist. The gears insist.”"
    : "Your lanterns gutter and die, and Vex winds her key with a satisfied click. The table is yours to try again.";
  document.getElementById("end-stats").innerHTML = `
    <div class="stat-box"><b>${state.round}</b><span>Rounds</span></div>
    <div class="stat-box"><b>${state.stats.cardsPlayed}</b><span>Cards played</span></div>
    <div class="stat-box"><b>${state.stats.damageDealt}</b><span>Damage dealt</span></div>
    <div class="stat-box"><b>${Math.max(0, state.player.hp)}</b><span>Your HP left</span></div>`;
  document.getElementById("end-screen").classList.remove("hidden");
  if (won) sfx.win(); else sfx.lose();
}

function startDuel() {
  state = newGame({ seed: Math.floor(Math.random() * 1e9), difficulty });
  clearSelection();
  ui.busy = false;
  document.getElementById("title-screen").classList.add("hidden");
  document.getElementById("end-screen").classList.add("hidden");
  showToast(stage, "Round 1");
  sfx.play();
  afterMove();
}

// ---- wiring -------------------------------------------------------------------

function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 800);
  stage.style.transform = `scale(${scale})`;
}
addEventListener("resize", fitStage);
fitStage();

document.getElementById("foe-portrait").innerHTML = vexPortrait();
document.getElementById("player-portrait").innerHTML = playerPortrait();
renderTitleCards(makeInstance);
startSparkles(document.getElementById("sparkles"));

document.getElementById("start-btn").addEventListener("click", startDuel);
document.getElementById("again-btn").addEventListener("click", startDuel);
document.getElementById("menu-btn").addEventListener("click", () => {
  document.getElementById("end-screen").classList.add("hidden");
  document.getElementById("title-screen").classList.remove("hidden");
});
document.getElementById("end-turn").addEventListener("click", playerEndsTurn);
const helpScreen = document.getElementById("help-screen");
document.getElementById("help-btn").addEventListener("click", () => helpScreen.classList.remove("hidden"));
document.getElementById("help-close").addEventListener("click", () => helpScreen.classList.add("hidden"));
const muteBtn = document.getElementById("mute-btn");
function toggleMute() {
  setMuted(!isMuted());
  muteBtn.textContent = isMuted() ? "♪ Muted" : "♪ Sound";
}
muteBtn.addEventListener("click", toggleMute);

for (const btn of document.querySelectorAll(".diff-btn")) {
  btn.addEventListener("click", () => {
    difficulty = btn.dataset.diff;
    document.querySelectorAll(".diff-btn").forEach((b) => b.classList.toggle("selected", b === btn));
    sfx.click();
  });
}

addEventListener("keydown", (event) => {
  const titleUp = !document.getElementById("title-screen").classList.contains("hidden");
  const endUp = !document.getElementById("end-screen").classList.contains("hidden");
  if (event.key === "h" || event.key === "H") {
    helpScreen.classList.toggle("hidden");
    return;
  }
  if (event.key === "m" || event.key === "M") { toggleMute(); return; }
  if (event.key === "Enter" && (titleUp || endUp)) { startDuel(); return; }
  if (titleUp || endUp || !helpScreen.classList.contains("hidden")) return;
  if (event.key === "Escape") { clearSelection(); refresh(); return; }
  if (event.key === " " || event.key === "e" || event.key === "E") {
    event.preventDefault();
    playerEndsTurn();
    return;
  }
  const n = Number(event.key);
  if (n >= 1 && n <= 7) {
    const card = state.player.hand[n - 1];
    if (card) handlers.onHandCard(card);
  }
});

// ---- boot: title by default, staged scenes for screenshots --------------------

if (shot && shot !== "title") {
  stageScene(state, shot);
  document.getElementById("title-screen").classList.add("hidden");
  refresh();
  if (shot === "victory") showEndScreen("won");
  if (shot === "defeat") showEndScreen("lost");
} else {
  // A dressed table behind the title panel, so the cover shows the game.
  stageScene(state, "battle");
  refresh();
}
