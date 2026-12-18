// npm run validate
// Checks data/ against the contracts and the cross-record rules, and checks that
// contracts/catalog.schema.json is up to date with contracts/index.ts.
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { z } from "zod";
import { validateAll } from "../src/validate.js";
import { Catalog, Evidence, Candidate, SkillListItem } from "../contracts/index.js";

const root = resolve(import.meta.dirname, "..");
const read = (f: string) => JSON.parse(readFileSync(join(root, f), "utf8"));
const catalog = read("data/catalog.json"), evidence = read("data/evidence.json"), candidates = read("data/candidates.json");
const problems = validateAll(catalog, evidence, candidates);

const bundle = z.object({ catalog: Catalog, evidence: z.array(Evidence), candidates: z.array(Candidate), listItem: SkillListItem });
const fresh = z.toJSONSchema(bundle, { target: "draft-2020-12", io: "output" });
const saved = read("contracts/catalog.schema.json");
delete saved.$comment;
if (JSON.stringify(saved) !== JSON.stringify(fresh)) problems.push("contracts/catalog.schema.json is out of date: run npm run schema:export");

// the public catalogue only holds approved Yes skills
const approved = read("data/editorial/approved.json").entries as { id: string; pick: string }[];
const yes = new Set(approved.filter((e) => e.pick === "Yes").map((e) => e.id));
for (const s of catalog.skills) if (!yes.has(s.id)) problems.push(`${s.id} is published but not approved as Yes`);
const cut = approved.filter((e) => e.pick === "Cut").map((e) => e.id);
for (const id of cut) if (catalog.skills.some((s: { id: string }) => s.id === id) || candidates.some((c: { id: string }) => c.id === id)) problems.push(`${id} was cut but appears in the output`);

if (problems.length) {
  console.error(`${problems.length} problem(s):`);
  for (const p of problems) console.error(" - " + p);
  process.exit(1);
}
const verified = catalog.skills.filter((s: { verification: string }) => s.verification === "verified").length;
console.log(`Valid. ${catalog.skills.length} records (${verified} verified, ${catalog.skills.length - verified} partial), ${candidates.length} candidates, ${evidence.length} evidence items. Snapshot ${catalog.snapshotRevision}.`);
