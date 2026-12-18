// Server-only loader. Reads the committed snapshot from data/, validates it, and
// exposes the same dispatch the MCP uses. Import this from route handlers, not from
// browser code (browser code can import src/index.ts with a catalog it fetched).
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createLoadout, dispatch, type Loadout } from "./index.js";
import { validateAll } from "./validate.js";
import type { Catalog, Evidence, Candidate } from "../contracts/index.js";

export const PACKAGE_ROOT = resolve(import.meta.dirname, "..");

export function loadSnapshot(dataDir = join(PACKAGE_ROOT, "data")) {
  const read = <T>(f: string): T => JSON.parse(readFileSync(join(dataDir, f), "utf8")) as T;
  const catalog = read<Catalog>("catalog.json");
  const evidence = read<Evidence[]>("evidence.json");
  const candidates = read<Candidate[]>("candidates.json");
  const problems = validateAll(catalog, evidence, candidates);
  if (problems.length) throw new Error(`Snapshot in ${dataDir} is invalid:\n${problems.slice(0, 10).join("\n")}`);
  return { catalog, evidence, candidates };
}

let cached: { loadout: Loadout; evidence: Evidence[] } | null = null;
export function getLoadout(): Loadout {
  if (!cached) {
    const s = loadSnapshot(process.env.LOADOUT_DATA_DIR);
    const budget = process.env.LOADOUT_BUDGET_TOKENS ? Number(process.env.LOADOUT_BUDGET_TOKENS) : undefined;
    cached = { loadout: createLoadout(s.catalog, { budgetTokens: budget && budget > 0 ? budget : undefined }), evidence: s.evidence };
  }
  return cached.loadout;
}
export function getEvidence(ids: string[]): Evidence[] {
  getLoadout();
  const want = new Set(ids);
  return cached!.evidence.filter((e) => want.has(e.id));
}

/** For a route handler: `return Response.json(handle(op, await req.json()))`. */
export function handle(op: string, input: unknown) {
  return dispatch(getLoadout(), op, input);
}
