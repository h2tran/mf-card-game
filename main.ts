// Starfall Skirmish — hand-in program (Node 22, standard library only).
// The game itself is the static site under game/ (open game/index.html in a
// desktop browser, or run `node serve.ts` and visit http://localhost:8080).
// This program copies game/ and screenshots/ beside it into the output
// directory (/output in the grader, $MAKEFUN_OUTPUT_DIR elsewhere) and
// writes dossier.json there with the kit's vendored buildDossier, so the
// judge sees the screenshots and a source outline of exactly what shipped.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Caps from the competition kit: dossier text, screenshot count/size, and
// the game tree's file/byte/path limits. buildDossier enforces them and
// refuses with a DossierError naming the first cap an entry breaks.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyInto(name: string): void {
  const from = join(root, name);
  if (!existsSync(from)) {
    console.error(`main.ts: ${name}/ is missing beside main.ts`);
    process.exitCode = 1;
    return;
  }
  cpSync(from, join(out, name), { recursive: true });
}

mkdirSync(out, { recursive: true });
copyInto("game");
copyInto("screenshots");

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, "dossier.json"), dossier);
  const shots = existsSync(join(root, "screenshots"))
    ? "screenshots/ (cover first by name)"
    : "no screenshots/";
  console.log(`Starfall Skirmish handed in: game/, ${shots} and dossier.json (${dossier.length} bytes) in ${out}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier refused — ${err.message}`);
    console.error("Fix the named cap (screenshot size/count or game tree limits) and run again.");
    process.exitCode = 1;
  } else {
    throw err;
  }
}
