// Starfall Skirmish — turning game state into the table you see.
// render(state, ui) rebuilds the dynamic zones (hands, boards, HUD, log)
// from scratch each time; main.js owns the ui selection state and the
// click handlers, which it attaches through the callbacks passed in.

import { SUITS, cardById } from "./cards.js";
import { canPlay, legalAttackTargets } from "./state.js";
import { cardArt } from "./effects.js";

const $ = (id) => document.getElementById(id);

const KEYWORD_LABEL = { swift: "Swift", guard: "Guard", venom: "Venom" };

// One face-up card element, used in hand, on the board and on the title.
export function cardElement(card, { small = false } = {}) {
  const def = cardById(card.defId);
  const el = document.createElement("div");
  el.className = `card suit-${card.suit}${card.kind === "spell" ? " spell" : ""}`;
  el.dataset.uid = card.uid;
  const typeLine = card.kind === "creature"
    ? `${SUITS[card.suit].label} creature`
    : `${SUITS[card.suit].label} spell`;
  const keyword = card.keyword
    ? `<span class="keyword-chip">${KEYWORD_LABEL[card.keyword]}</span>` : "";
  const stats = card.kind === "creature"
    ? `<span class="stat atk" title="Attack">⚔${card.atk}</span>
       <span class="stat hp${card.hp < card.maxHp ? " damaged" : ""}" title="Health">♥${card.hp}</span>`
    : "";
  el.innerHTML = `
    <span class="cost-gem" title="Cost">${card.cost}</span>
    <div class="suit-band">
      <div class="card-name">${card.name}</div>
      <div class="card-type">${typeLine}</div>
    </div>
    ${keyword}
    <div class="art"><span class="art-stars"></span>${cardArt(card.defId, card.suit)}</div>
    <div class="rules"><span>${def.text}</span></div>
    ${stats}`;
  if (small) el.classList.add("board-card");
  return el;
}

function energyCrystals(hero) {
  let html = "";
  for (let i = 0; i < hero.maxCrystals; i++) {
    html += `<span class="crystal${i < hero.crystals ? "" : " spent"}"></span>`;
  }
  html += `<span class="energy-label">${hero.crystals}/${hero.maxCrystals}</span>`;
  return html;
}

function renderHero(side, state) {
  const hero = state[side];
  $(`${side === "foe" ? "foe" : "player"}-hp`).textContent = Math.max(0, hero.hp);
  $(`${side === "foe" ? "foe" : "player"}-hp-fill`).style.width =
    `${Math.max(0, (hero.hp / hero.maxHp) * 100)}%`;
  $(`${side === "foe" ? "foe" : "player"}-energy`).innerHTML = energyCrystals(hero);
  $(`${side === "foe" ? "foe" : "player"}-deck-count`).textContent = hero.deck.length;
}

function renderFoeHand(state) {
  const zone = $("foe-hand");
  zone.innerHTML = "";
  const count = state.foe.hand.length;
  state.foe.hand.forEach((_, i) => {
    const back = document.createElement("div");
    back.className = "card-back";
    const tilt = count > 1 ? (i - (count - 1) / 2) * 5 : 0;
    const drop = Math.abs(i - (count - 1) / 2) * 4;
    back.style.transform = `rotate(${tilt}deg) translateY(${drop + 2}px)`;
    zone.appendChild(back);
  });
}

function renderPlayerHand(state, ui, handlers) {
  const zone = $("player-hand");
  zone.innerHTML = "";
  const count = state.player.hand.length;
  state.player.hand.forEach((card, i) => {
    const slot = document.createElement("div");
    slot.className = "hand-slot";
    const tilt = count > 1 ? (i - (count - 1) / 2) * 4.5 : 0;
    const drop = Math.abs(i - (count - 1) / 2) ** 2 * 2.2;
    slot.style.transform = `rotate(${tilt}deg) translateY(${drop}px)`;
    slot.style.zIndex = String(i + 1);
    const el = cardElement(card);
    const playable = state.turn === "player" && state.phase === "playing" && canPlay(state, "player", card);
    el.classList.add(playable ? "playable" : "unplayable");
    if (ui.selectedCardUid === card.uid) el.classList.add("selected");
    el.title = playable ? `Play ${card.name} (key ${i + 1})` : card.name;
    el.addEventListener("click", () => handlers.onHandCard(card));
    slot.appendChild(el);
    const badge = document.createElement("span");
    badge.className = "key-badge";
    badge.textContent = String(i + 1);
    slot.appendChild(badge);
    zone.appendChild(slot);
  });
}

function renderBoard(side, state, ui, handlers) {
  const zone = $(side === "foe" ? "foe-board" : "player-board");
  zone.innerHTML = "";
  const hero = state[side];
  const targeting = ui.mode === "target-spell" || ui.mode === "target-attack";
  const legal = targeting && side === "foe" ? legalAttackTargets(state, "player") : null;

  for (let slotIndex = 0; slotIndex < 4; slotIndex++) {
    const creature = hero.board[slotIndex];
    if (!creature) {
      const empty = document.createElement("div");
      empty.className = "empty-slot";
      zone.appendChild(empty);
      continue;
    }
    const el = cardElement(creature, { small: true });
    if (creature.justPlayed) el.classList.add("just-played");
    if (side === "player" && state.turn === "player" && state.phase === "playing") {
      if (creature.ready && ui.mode === "idle") el.classList.add("ready");
      if (!creature.ready) el.classList.add("exhausted");
      if (ui.selectedAttackerUid === creature.uid) el.classList.add("selected");
    }
    if (side === "foe" && !creature.ready && state.turn === "foe") el.classList.add("exhausted");
    // Target highlights while the player is choosing.
    if (ui.mode === "target-attack" && side === "foe"
        && legal.creatures.some((c) => c.uid === creature.uid)) {
      el.classList.add("targetable");
    }
    if (ui.mode === "target-spell" && ui.spellTargetKind === "any" && side === "foe") {
      el.classList.add("targetable");
    }
    if (ui.mode === "target-spell" && ui.spellTargetKind === "friendly" && side === "player") {
      el.classList.add("friendly-target");
    }
    el.addEventListener("click", () => handlers.onBoardCreature(side, creature));
    zone.appendChild(el);
  }
}

function renderBanner(state, ui) {
  const banner = $("turn-banner");
  if (state.phase === "won") banner.textContent = "Victory!";
  else if (state.phase === "lost") banner.textContent = "Defeat";
  else if (ui.mode === "target-attack") banner.textContent = "Choose a target";
  else if (ui.mode === "target-spell") banner.textContent = "Choose a target";
  else if (state.turn === "player") banner.textContent = "Your turn";
  else banner.textContent = "Madame Vex's turn";
  banner.classList.toggle("foe-turn", state.turn === "foe" && state.phase === "playing");
  $("round-chip").textContent = `Round ${state.round}`;
  $("end-turn").disabled = !(state.turn === "player" && state.phase === "playing" && !ui.busy);
}

function renderPortraits(state, ui, handlers) {
  const foe = $("foe-portrait");
  const legal = ui.mode === "target-attack" ? legalAttackTargets(state, "player") : null;
  const foeTargetable = (ui.mode === "target-attack" && legal.hero)
    || (ui.mode === "target-spell" && ui.spellTargetKind === "any");
  foe.classList.toggle("targetable", Boolean(foeTargetable));
  foe.onclick = () => handlers.onHero("foe");
  $("player-portrait").onclick = () => handlers.onHero("player");
}

function renderLog(state) {
  $("log").innerHTML = state.log.map((line) => `<div>${line}</div>`).join("");
}

export function render(state, ui, handlers) {
  renderHero("foe", state);
  renderHero("player", state);
  renderFoeHand(state);
  renderBoard("foe", state, ui, handlers);
  renderBoard("player", state, ui, handlers);
  renderPlayerHand(state, ui, handlers);
  renderBanner(state, ui);
  renderPortraits(state, ui, handlers);
  renderLog(state);
  // just-played is a one-frame animation class; clear it after painting.
  for (const side of ["player", "foe"]) {
    for (const creature of state[side].board) creature.justPlayed = false;
  }
}

// Decorative fanned cards behind the title panel.
export function renderTitleCards(makeInstance) {
  const zone = $("title-cards");
  zone.innerHTML = "";
  const picks = [
    { id: "ash-phoenix", left: 56, top: 150, rot: -13 },
    { id: "reef-guardian", left: 168, top: 330, rot: -6 },
    { id: "comet-rider", left: 980, top: 150, rot: 12 },
    { id: "briar-warden", left: 968, top: 350, rot: 6 },
    { id: "nova-flare", left: 84, top: 520, rot: -4 },
    { id: "mist-serpent", left: 1052, top: 530, rot: 5 },
  ];
  for (const pick of picks) {
    const el = cardElement(makeInstance(pick.id));
    el.style.left = `${pick.left}px`;
    el.style.top = `${pick.top}px`;
    el.style.transform = `rotate(${pick.rot}deg)`;
    zone.appendChild(el);
  }
}
