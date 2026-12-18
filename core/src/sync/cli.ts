// npm run sync [-- --offline] [-- --restore]
// Builds the catalogue into data/. The previous snapshot is copied to data/previous/ first.
import { existsSync, mkdirSync, copyFileSync, writeFileSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { build } from "./build.js";
import { validateAll } from "../validate.js";

const root = resolve(import.meta.dirname, "../..");
const args = new Set(process.argv.slice(2));
const FILES = ["catalog.json", "evidence.json", "candidates.json"];
const data = join(root, "data");
const prevDir = join(data, "previous");

if (args.has("--restore")) {
  for (const f of FILES) {
    if (!existsSync(join(prevDir, f))) { console.error(`No previous ${f} to restore.`); process.exit(1); }
  }
  for (const f of FILES) copyFileSync(join(prevDir, f), join(data, f));
  console.log("Restored the previous snapshot from data/previous/.");
  process.exit(0);
}

const cacheDir = resolve(process.env.LOADOUT_CACHE_DIR ?? join(root, ".cache/repos"));
mkdirSync(cacheDir, { recursive: true });
const readPrev = () => existsSync(join(data, "catalog.json"))
  ? { catalog: JSON.parse(readFileSync(join(data, "catalog.json"), "utf8")), evidence: JSON.parse(readFileSync(join(data, "evidence.json"), "utf8")) }
  : null;

const maxAge = process.env.LOADOUT_SKILLS_SH_MAX_AGE_DAYS ? Number(process.env.LOADOUT_SKILLS_SH_MAX_AGE_DAYS) : undefined;
const res = await build({ root, cacheDir, offline: args.has("--offline"), now: new Date().toISOString(), previous: readPrev(), skillsShMaxAgeDays: maxAge });
const problems = validateAll(res.catalog, res.evidence, res.candidates);
if (problems.length) {
  console.error(`Not written: ${problems.length} validation problem(s).`);
  for (const p of problems.slice(0, 30)) console.error(" - " + p);
  process.exit(1);
}
mkdirSync(prevDir, { recursive: true });
for (const f of FILES) if (existsSync(join(data, f))) copyFileSync(join(data, f), join(prevDir, f));
writeFileSync(join(data, "catalog.json"), JSON.stringify(res.catalog, null, 1) + "\n");
writeFileSync(join(data, "evidence.json"), JSON.stringify(res.evidence, null, 1) + "\n");
writeFileSync(join(data, "candidates.json"), JSON.stringify(res.candidates, null, 1) + "\n");
mkdirSync(join(root, "reports"), { recursive: true });
writeFileSync(join(root, "reports/gaps.json"), JSON.stringify({ generatedAt: res.catalog.generatedAt, snapshotRevision: res.catalog.snapshotRevision, gaps: res.gaps }, null, 1) + "\n");
for (const l of res.log) console.log(l);
console.log(`Wrote ${res.catalog.skills.length} records, ${res.candidates.length} candidates, ${res.evidence.length} evidence items. Snapshot ${res.catalog.snapshotRevision}. ${res.gaps.length} gaps in reports/gaps.json.`);
