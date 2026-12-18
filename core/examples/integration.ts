// npm run example            run every sample request and compare with responses.json
// npm run example -- --update  rewrite responses.json from the current snapshot
// Shows how an app uses the core: load once on the server, call one function per request.
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { getLoadout, handle } from "../src/server.js";

const root = resolve(import.meta.dirname, "..");
const requests = JSON.parse(readFileSync(join(root, "examples/requests.json"), "utf8")) as { name: string; op: string; input: unknown }[];
const loadout = getLoadout();
console.log(`Loaded ${loadout.size} skills, snapshot ${loadout.snapshotRevision}.`);

const responses: Record<string, unknown> = {};
for (const r of requests) responses[r.name] = JSON.parse(JSON.stringify(handle(r.op, r.input)));

if (process.argv.includes("--update")) {
  writeFileSync(join(root, "examples/responses.json"), JSON.stringify({ snapshotRevision: loadout.snapshotRevision, responses }, null, 1) + "\n");
  console.log(`Wrote ${requests.length} responses.`);
  process.exit(0);
}
const saved = JSON.parse(readFileSync(join(root, "examples/responses.json"), "utf8"));
let diff = 0;
for (const r of requests) {
  const same = isDeepStrictEqual(saved.responses[r.name], responses[r.name]);
  if (!same) diff++;
  const res = responses[r.name] as { ok: boolean; error?: { code: string } };
  console.log(`${same ? "same" : "DIFF"}  ${r.name.padEnd(28)} ${r.op}${res.ok ? "" : ` -> ${res.error!.code}`}`);
}
if (saved.snapshotRevision !== loadout.snapshotRevision) console.log(`Note: responses.json was made from snapshot ${saved.snapshotRevision}; run with --update after a sync.`);
console.log(diff ? `${diff} response(s) differ from examples/responses.json` : `All ${requests.length} responses match examples/responses.json`);
process.exit(diff ? 1 : 0);
