// npm run schema:export  writes contracts/catalog.schema.json from the zod contracts
import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { Catalog, Evidence, Candidate, SkillListItem, SCHEMA_VERSION } from "../contracts/index.js";
import { z } from "zod";

const root = resolve(import.meta.dirname, "..");
const bundle = z.object({ catalog: Catalog, evidence: z.array(Evidence), candidates: z.array(Candidate), listItem: SkillListItem });
const schema = z.toJSONSchema(bundle, { target: "draft-2020-12", io: "output" });
const out = { $comment: `Generated from contracts/index.ts, schema version ${SCHEMA_VERSION}. Do not edit by hand.`, ...schema };
writeFileSync(join(root, "contracts/catalog.schema.json"), JSON.stringify(out, null, 1) + "\n");
console.log("Wrote contracts/catalog.schema.json");
