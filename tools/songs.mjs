// Fetches the extracts of the blind test before the party, so that it needs no internet.
//   pnpm songs        fetches those that are missing; can be stopped and started again
//   pnpm songs off    deletes them all, once the party is over
import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import { CATALOGUE } from "../src/blindtest/catalogue.ts";
import { downloaded, extractPath, EXTRACTS, fetchExtract } from "../src/blindtest/deezer.ts";

/** Deezer accepts 50 requests every 5 seconds: each of the lanes starts at most one song per second. */
const LANES = 8, PACE = 1000, TRIES = 4;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

if (process.argv[2] === "off") {
  await rm(EXTRACTS, { recursive: true, force: true });
  console.log("Les extraits sont effacés.");
  process.exit();
}

await mkdir(EXTRACTS, { recursive: true });
const all = Object.values(CATALOGUE).flat(), ready = downloaded();
const waiting = all.filter(([track]) => !ready.has(track));
const missing = [];
let done = all.length - waiting.length;

async function fetchOne([track, artist, title]) {
  for (let attempt = 1; ; attempt++) {
    try {
      const sound = await fetchExtract(track);
      // Under its final name only once complete: a stop halfway leaves no broken song.
      await writeFile(`${extractPath(track)}.part`, sound);
      await rename(`${extractPath(track)}.part`, extractPath(track));
      done++;
      return;
    } catch {
      if (attempt === TRIES) return void missing.push(`${artist} - ${title}`);
      await wait(attempt * 2000);
    }
  }
}

await Promise.all(Array.from({ length: LANES }, async () => {
  for (let song; (song = waiting.shift());) {
    await Promise.all([fetchOne(song), wait(PACE)]);
    process.stdout.write(`\r${done} chansons sur ${all.length}`);
  }
}));

console.log(`\r${done} chansons sur ${all.length}${missing.length ? "" : " : tout est prêt, même sans Internet."}`);
if (missing.length) {
  console.log(`Il en manque ${missing.length}, relance « pnpm songs » :\n${missing.slice(0, 20).map((name) => `- ${name}`).join("\n")}`);
  process.exitCode = 1;
}
