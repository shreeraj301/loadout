// Checks the catalogue beyond its schema: references, IDs, honest unknowns.
// Browser-safe (no Node imports).
import { Catalog, Evidence, Candidate } from "../contracts/index.js";
import { z } from "zod";

export function validateAll(catalog: unknown, evidence: unknown, candidates: unknown): string[] {
  const out: string[] = [];
  const c = Catalog.safeParse(catalog);
  if (!c.success) return c.error.issues.slice(0, 30).map((i) => `catalog ${i.path.join(".")}: ${i.message}`);
  const e = z.array(Evidence).safeParse(evidence);
  if (!e.success) return e.error.issues.slice(0, 30).map((i) => `evidence ${i.path.join(".")}: ${i.message}`);
  const k = z.array(Candidate).safeParse(candidates);
  if (!k.success) return k.error.issues.slice(0, 30).map((i) => `candidates ${i.path.join(".")}: ${i.message}`);

  const evIds = new Set(e.data.map((x) => x.id));
  const ids = new Set<string>();
  const names = new Map<string, string>();
  for (const s of c.data.skills) {
    if (ids.has(s.id)) out.push(`duplicate id ${s.id}`);
    ids.add(s.id);
    for (const n of [s.id, ...s.aliases]) {
      const prev = names.get(n);
      if (prev && prev !== s.id) out.push(`name "${n}" points at both ${prev} and ${s.id}`);
      names.set(n, s.id);
    }
  }
  for (const s of c.data.skills) {
    for (const ref of s.evidence) if (!evIds.has(ref)) out.push(`${s.id}: evidence ${ref} missing`);
    JSON.stringify(s, (key, v) => { if (key === "ref" && typeof v === "string" && !s.evidence.includes(v)) out.push(`${s.id}: ref ${v} not listed in record evidence`); return v; });
    for (const r of s.discovery.related) if (!ids.has(r.id)) out.push(`${s.id}: related ${r.id} not in catalogue`);
    for (const x of s.behaviour.conflicts) if (!ids.has(x.with)) out.push(`${s.id}: conflict with ${x.with} not in catalogue`);
    // a missing value must never be stored as zero
    for (const m of [s.activity.installs, s.activity.repoStars]) {
      if (m.state !== "ok" && m.state !== "stale" && m.value !== null) out.push(`${s.id}: ${m.unit} has value with state ${m.state}`);
      if (m.value === null && !m.reason) out.push(`${s.id}: ${m.unit} missing without a reason`);
    }
    if (s.trust.state === "unlisted" && s.trust.checks.length) out.push(`${s.id}: unlisted but has audit checks`);
    for (const t of [s.usage.alwaysLoaded, s.usage.onTrigger, s.usage.optionalReferences]) if (t.tokens === null && !t.reason) out.push(`${s.id}: token count missing without a reason`);
    if (s.behaviour.rulesState === "summarised" && !s.behaviour.rules.length) out.push(`${s.id}: summarised but no rules`);
    for (const r of s.behaviour.rules) if (r.anchor.commit !== s.identity.commit && s.freshness.find((f) => f.provider === "github")?.state === "ok") out.push(`${s.id}: rule ${r.id} anchored to another commit`);
    if (!s.install.routes.length) out.push(`${s.id}: no install route`);
  }
  for (const k2 of k.data) if (ids.has(k2.id)) out.push(`${k2.id}: both listed and a candidate`);
  return out;
}
