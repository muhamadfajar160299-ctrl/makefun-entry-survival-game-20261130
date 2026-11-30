// Lumen Hollow — the entrypoint program. It copies game/ and
// screenshots/ from this repository into the output directory and
// writes the dossier there with buildDossier from the kit's
// vendored library. It never deletes anything: the grader mounts
// the output directory and runs this program as an unprivileged
// user, so deleting it would fail the whole grade. Every path is
// resolved from this script's own location, never from the working
// directory, and both runs write identical bytes.
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const gameDir = join(here, "game");
const screenshotsDir = join(here, "screenshots");

mkdirSync(outDir, { recursive: true });
cpSync(gameDir, join(outDir, "game"), { recursive: true });
cpSync(screenshotsDir, join(outDir, "screenshots"), { recursive: true });

const dossier = buildDossier(here, {
  text_max_bytes: 163840,
  dossier_max_bytes: 1572864,
});
writeFileSync(join(outDir, "dossier.json"), dossier);
