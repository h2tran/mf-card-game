// Starfall Skirmish — hand-drawn SVG icons and portraits, synthesized
// sound effects and the drifting sparkle layer behind the table.
// No image or audio files: everything here is code, so the game loads
// offline from its own folder.

const PATHS = {
  ember: "M32 4 C40 18 52 24 52 40 a20 20 0 1 1 -40 0 C12 26 24 18 32 4 Z",
  tide: "M6 40 C16 28 24 50 34 38 C44 26 50 44 58 36 L58 52 C48 62 40 44 30 54 C20 64 12 50 6 56 Z M10 22 C20 12 28 30 38 20 C46 12 52 24 58 18 L58 30 C48 38 40 22 30 32 C20 42 14 30 10 34 Z",
  thorn: "M50 6 C26 10 12 26 12 50 C36 46 50 30 50 6 Z M14 52 C22 38 34 24 48 12 C36 28 24 42 14 52 Z",
  star: "M32 3 L39 24 L61 25 L43 38 L49 60 L32 47 L15 60 L21 38 L3 25 L25 24 Z",
  sword: "M46 4 L56 14 L30 44 L22 36 Z M18 34 L30 46 L22 54 L12 44 Z M10 50 L16 56 L10 62 L4 56 Z",
  shield: "M32 4 L54 12 V30 C54 46 44 56 32 61 C20 56 10 46 10 30 V12 Z",
  bolt: "M36 3 L14 36 H29 L24 61 L50 26 H35 Z",
  moon: "M44 6 A26 26 0 1 0 58 44 A21 21 0 0 1 44 6 Z",
  gear: "M32 22 a10 10 0 1 0 0.01 0 M32 6 l4 8 8-3 1 9 9 2 -4 8 7 6 -8 5 3 9 -9 0 -3 8 -8-5 -8 5 -3-8 -9 0 3-9 -8-5 7-6 -4-8 9-2 1-9 8 3 Z",
};

export function suitIcon(suit, fill = "#fff3d0") {
  const inner = suit === "ember"
    ? `<path d="${PATHS.ember}" fill="${fill}"/><path d="M32 26 C37 33 42 36 42 44 a10 10 0 1 1 -20 0 C22 37 27 33 32 26 Z" fill="#f2761d"/>`
    : `<path d="${PATHS[suit] ?? PATHS.star}" fill="${fill}"/>`;
  return `<svg viewBox="0 0 64 64" aria-hidden="true">${inner}</svg>`;
}

// Which icon each card shows in its art window.
const CARD_ART = {
  "ember-imp": "ember", "cinder-hound": "ember", "ash-phoenix": "ember",
  "spark-volley": "bolt", "ember-surge": "bolt",
  "tide-sprite": "tide", "reef-guardian": "shield", "mist-serpent": "tide",
  "healing-rain": "tide", "tidal-crash": "tide",
  "thorn-cub": "thorn", "briar-warden": "shield", "lantern-golem": "star",
  "grove-blessing": "thorn",
  "star-squire": "sword", "moon-oracle": "moon", "comet-rider": "star",
  "star-chart": "star", "nova-flare": "star",
};

export function cardArt(defId, suit) {
  const icon = CARD_ART[defId] ?? suit;
  return suitIcon(icon);
}

// Madame Vex: top hat, brass goggles, clockwork grin. Original SVG portrait.
export function vexPortrait() {
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="54" r="34" fill="#f2c79b"/>
    <path d="M16 92 C22 74 78 74 84 92 L84 100 L16 100 Z" fill="#4a1d6e"/>
    <path d="M38 82 L50 96 L62 82 L56 78 L50 86 L44 78 Z" fill="#ffd23c"/>
    <rect x="30" y="6" width="40" height="34" rx="4" fill="#241848"/>
    <rect x="30" y="32" width="40" height="8" fill="#7b3fd4"/>
    <ellipse cx="50" cy="42" rx="34" ry="7" fill="#241848"/>
    <circle cx="50" cy="23" r="7" fill="#d8b25a"/><circle cx="50" cy="23" r="3" fill="#241848"/>
    <circle cx="38" cy="56" r="9" fill="none" stroke="#d8b25a" stroke-width="3.5"/>
    <circle cx="62" cy="56" r="9" fill="none" stroke="#d8b25a" stroke-width="3.5"/>
    <path d="M47 56 H53" stroke="#d8b25a" stroke-width="3"/>
    <circle cx="38" cy="56" r="3" fill="#241848"/><circle cx="62" cy="56" r="3" fill="#241848"/>
    <path d="M38 74 C44 80 56 80 62 73" fill="none" stroke="#8f2d3e" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="27" cy="68" r="4.5" fill="#e89a7a" opacity=".8"/>
    <circle cx="73" cy="68" r="4.5" fill="#e89a7a" opacity=".8"/>
    <path d="M18 50 C14 66 18 80 24 88 L30 84 C25 74 24 62 26 52 Z" fill="#3b1d6e"/>
    <path d="M82 50 C86 66 82 80 76 88 L70 84 C75 74 76 62 74 52 Z" fill="#3b1d6e"/>
  </svg>`;
}

// The player: hooded wandering duelist with a lantern.
export function playerPortrait() {
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    <path d="M50 4 C72 10 82 30 80 52 L88 100 L12 100 L20 52 C18 30 28 10 50 4 Z" fill="#0f5a4a"/>
    <circle cx="50" cy="48" r="24" fill="#f2c79b"/>
    <path d="M26 46 C28 28 72 28 74 46 C66 34 34 34 26 46 Z" fill="#0a4236"/>
    <circle cx="41" cy="50" r="3.2" fill="#241848"/><circle cx="59" cy="50" r="3.2" fill="#241848"/>
    <path d="M42 63 C47 67 53 67 58 63" fill="none" stroke="#8f2d3e" stroke-width="3" stroke-linecap="round"/>
    <circle cx="33" cy="59" r="4" fill="#e89a7a" opacity=".8"/>
    <circle cx="67" cy="59" r="4" fill="#e89a7a" opacity=".8"/>
    <path d="M30 100 L50 78 L70 100 Z" fill="#d8b25a"/>
    <circle cx="82" cy="80" r="10" fill="#ffd23c" opacity=".9"/>
    <circle cx="82" cy="80" r="5" fill="#fff3c4"/>
    <rect x="78" y="66" width="8" height="5" rx="2" fill="#7a5a24"/>
  </svg>`;
}

// ---- synthesized sound -----------------------------------------------------

let audioCtx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    const t0 = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch { /* sound is decoration; never break the game for it */ }
}

export const sfx = {
  draw: () => tone(620, 0.09, "triangle", 0.05, 880),
  play: () => { tone(330, 0.14, "triangle", 0.12, 520); tone(660, 0.12, "sine", 0.07, null, 0.05); },
  spell: () => { tone(880, 0.22, "sine", 0.1, 1560); tone(1320, 0.18, "triangle", 0.06, 1980, 0.06); },
  attack: () => tone(220, 0.16, "sawtooth", 0.07, 90),
  hurt: () => tone(160, 0.2, "square", 0.06, 80),
  heal: () => { tone(523, 0.16, "sine", 0.09); tone(784, 0.2, "sine", 0.09, null, 0.1); },
  death: () => tone(420, 0.32, "triangle", 0.1, 70),
  turn: () => tone(494, 0.12, "triangle", 0.08, 659),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, "triangle", 0.12, null, i * 0.14)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, "triangle", 0.11, null, i * 0.17)),
  click: () => tone(740, 0.05, "triangle", 0.05),
  denied: () => tone(185, 0.14, "square", 0.05, 140),
};

// ---- floating combat text ---------------------------------------------------

export function spawnFloater(stage, anchorEl, text, kind = "dmg") {
  if (!anchorEl) return;
  const layer = stage.querySelector("#floaters");
  const stageBox = stage.getBoundingClientRect();
  const box = anchorEl.getBoundingClientRect();
  const scale = stageBox.width / 1280;
  const el = document.createElement("div");
  el.className = `floater ${kind}`;
  el.textContent = text;
  el.style.left = `${(box.left + box.width / 2 - stageBox.left) / scale}px`;
  el.style.top = `${(box.top + box.height / 3 - stageBox.top) / scale}px`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

export function showToast(stage, text) {
  const toast = stage.querySelector("#toast");
  toast.textContent = text;
  toast.classList.remove("show");
  void toast.offsetWidth; // restart the animation
  toast.classList.add("show");
}

// ---- drifting sparkles behind the felt --------------------------------------

export function startSparkles(canvas) {
  const ctx = canvas.getContext("2d");
  const motes = Array.from({ length: 70 }, () => ({
    x: Math.random() * 1280,
    y: Math.random() * 800,
    r: 0.8 + Math.random() * 2.1,
    speed: 6 + Math.random() * 16,
    sway: Math.random() * Math.PI * 2,
  }));
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, 1280, 800);
    for (const mote of motes) {
      mote.y -= mote.speed * dt;
      mote.sway += dt * 1.4;
      if (mote.y < -6) { mote.y = 806; mote.x = Math.random() * 1280; }
      const x = mote.x + Math.sin(mote.sway) * 12;
      ctx.beginPath();
      ctx.arc(x, mote.y, mote.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 226, 150, 0.55)";
      ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
