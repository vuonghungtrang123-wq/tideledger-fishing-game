// Tideledger hand-in program (Node 22, standard library only).
// It copies the static browser game and its screenshots to the output
// directory, then asks the vendored make.fun library to build dossier.json.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntry(): void {
  mkdirSync(output, { recursive: true });
  cpSync(join(root, "game"), join(output, "game"), { recursive: true });
  mkdirSync(join(output, "screenshots"), { recursive: true });
  if (existsSync(join(root, "screenshots"))) {
    cpSync(join(root, "screenshots"), join(output, "screenshots"), { recursive: true });
  }
}

function writeDossier(): void {
  try {
    writeFileSync(join(output, "dossier.json"), buildDossier(output, caps));
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`main.ts: dossier refused: ${error.message}`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

copyEntry();
writeDossier();
