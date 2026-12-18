/**
 * Loadout core operations. Pure functions over a Catalog: no Node, no network,
 * safe to run in the browser, in a route handler or in the MCP server.
 * Nothing here executes skill code or sends text anywhere.
 */
import {
  Catalog, SkillRecord, SkillListItem, Result, ErrorCode, AgentId,
  ListSkillsInput, KitInput, AnalyzeTaskInput, InstallPlanInput, MAX_KIT, DEFAULT_BUDGET_TOKENS,
} from "../contracts/index.js";
import { z } from "zod";

export * from "../contracts/index.js";

const ok = <T>(data: T): Result<T> => ({ ok: true, data });
const err = (code: ErrorCode, message: string, details?: unknown): Result<never> => ({ ok: false, error: { code, message, ...(details === undefined ? {} : { details }) } });

// ---------- text matching (deterministic, no model) ----------

const STOP = new Set("a an and are as at be by can do for from has have help how i if in into is it its me my of on or our out so than that the their them then there these this to too up use used uses using want was we what when where which while who why will with without you your yours skill skills agent claude user asks ask any all also just like make makes more most need new no not one only other own should some such very way".split(" "));
/** Small, explicit synonym list. Each entry adds words; it never removes the task's own words. */
export const SYNONYMS: Record<string, string[]> = {
  redo: ["redesign", "reshape"],
  revamp: ["redesign"],
  rework: ["redesign"],
  mobile: ["responsive"],
  ease: ["easing"],
  sideways: ["overflow", "horizontal"],
};
export function stem(w: string): string {
  let s = w.toLowerCase();
  if (s.length > 4) s = s.replace(/(ing|ed|s)$/, "");
  if (s.length > 3) s = s.replace(/e$/, "");
  if (/([b-df-hj-np-tv-z])\1$/.test(s)) s = s.slice(0, -1);
  return s;
}
/** Everyday verbs that say little about which skill fits. They count, but lightly. */
export const WEAK = new Set(["fix", "writ", "plan", "tun", "build", "creat", "add", "chang", "updat", "improv", "check", "help", "work", "get", "set", "run", "start", "show", "look", "feel", "keep", "mak", "pag"].map((w) => w));
export function words(text: string): string[] {
  return (text.toLowerCase().replace(/['’]s\b/g, "").match(/[a-z0-9][a-z0-9+#.-]*[a-z0-9+#]|[a-z0-9]/g) ?? []).filter((w) => !STOP.has(w));
}
function taskStems(task: string): { stems: Set<string>; own: Set<string>; added: string[] } {
  const ws = words(task);
  const added: string[] = [];
  for (const w of ws) for (const s of SYNONYMS[w] ?? []) added.push(s);
  const own = new Set(ws.map(stem));
  return { stems: new Set([...own, ...added.map(stem)]), own, added };
}

// ---------- factory ----------

export type LoadoutOptions = { budgetTokens?: number };

export function createLoadout(catalog: Catalog, options: LoadoutOptions = {}) {
  const parsed = Catalog.parse(catalog);
  const skills = parsed.skills;
  const byId = new Map(skills.map((s) => [s.id, s]));
  const byName = new Map<string, string>();
  for (const s of skills) for (const n of [s.id, s.slug, ...s.aliases]) byName.set(n.toLowerCase(), s.id);
  const budgetDefault = options.budgetTokens ?? DEFAULT_BUDGET_TOKENS;

  // document frequency of description stems, for weighting rare words higher
  const descStems = new Map<string, Set<string>>();
  const df = new Map<string, number>();
  for (const s of skills) {
    const set = new Set(words(`${s.behaviour.description} ${s.id.replace(/-/g, " ")}`).map(stem));
    descStems.set(s.id, set);
    for (const w of set) df.set(w, (df.get(w) ?? 0) + 1);
  }
  const idf = (w: string) => Math.log((skills.length + 1) / ((df.get(w) ?? 0) + 1));

  function resolveId(nameOrId: string): string | null {
    return byName.get(nameOrId.trim().toLowerCase()) ?? null;
  }
  function suggest(name: string): string[] {
    const n = name.toLowerCase();
    const dist = (a: string, b: string) => {
      const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
      for (let j = 1; j <= b.length; j++) d[0][j] = j;
      for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      return d[a.length][b.length];
    };
    return [...byName.keys()].map((k) => [k, dist(n, k)] as const).filter(([, d]) => d <= Math.max(2, Math.floor(n.length / 3))).sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0])).slice(0, 3).map(([k]) => byName.get(k)!);
  }
  function need(nameOrId: string): Result<SkillRecord> {
    const id = resolveId(nameOrId);
    if (!id) return err("UNKNOWN_SKILL", `No skill called "${nameOrId}".`, { suggestions: suggest(nameOrId) });
    return ok(byId.get(id)!);
  }
  const permalink = (s: SkillRecord, file: string, line?: number) => {
    const dir = s.identity.skillPath.replace(/\/?SKILL\.md$/, "");
    return `${s.identity.repositoryUrl}/blob/${s.identity.commit}/${dir ? dir + "/" : ""}${file}${line ? `#L${line}` : ""}`;
  };
  const trustSummary = (s: SkillRecord) => ({
    pass: s.trust.checks.filter((c) => c.status === "pass").length,
    warn: s.trust.checks.filter((c) => c.status === "warn").length,
    fail: s.trust.checks.filter((c) => c.status === "fail").length,
    state: s.trust.state,
  });

  function toListItem(s: SkillRecord): SkillListItem {
    return {
      id: s.id, slug: s.slug, displayName: s.displayName, maker: s.identity.maker.name, makerKind: s.identity.maker.kind,
      summary: s.discovery.summary, domain: s.discovery.domain, tags: s.discovery.tags,
      installs: s.activity.installs.value, installsState: s.activity.installs.state, repoStars: s.activity.repoStars.value,
      firstListed: s.activity.firstListed.value, latestSkillChange: s.activity.latestSkillChange.date,
      alwaysLoadedTokens: s.usage.alwaysLoaded.tokens, onTriggerTokens: s.usage.onTrigger.tokens,
      trustSummary: trustSummary(s), contentRevision: s.contentRevision, verification: s.verification,
    };
  }

  // ---------- listSkills ----------
  function listSkills(input: z.input<typeof ListSkillsInput> = {}) {
    const p = ListSkillsInput.safeParse(input);
    if (!p.success) return err("INVALID_INPUT", p.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
    const q = p.data;
    let rows = skills.slice();
    if (q.query) {
      const qs = words(q.query).map(stem);
      rows = rows.filter((s) => {
        const hay = new Set(words(`${s.id} ${s.aliases.join(" ")} ${s.discovery.summary} ${s.behaviour.description} ${s.identity.maker.name} ${s.discovery.tags.join(" ")}`).map(stem));
        return qs.every((w) => hay.has(w) || [...hay].some((h) => h.startsWith(w)));
      });
    }
    if (q.domain) rows = rows.filter((s) => s.discovery.domain.toLowerCase() === q.domain!.toLowerCase());
    if (q.maker) rows = rows.filter((s) => s.identity.maker.name.toLowerCase() === q.maker!.toLowerCase());
    if (q.agent) rows = rows.filter((s) => s.install.routes.some((r) => r.agent === q.agent && r.status !== "unsupported"));
    if (q.trust === "no-fail") rows = rows.filter((s) => s.trust.checks.every((c) => c.status !== "fail"));
    if (q.trust === "all-pass") rows = rows.filter((s) => s.trust.checks.length > 0 && s.trust.checks.every((c) => c.status === "pass"));
    const sort = q.sort ?? "installs";
    const num = (v: number | null, desc = true) => (v === null ? Infinity : desc ? -v : v); // unknowns last, never as zero
    const key: Record<typeof sort, (s: SkillRecord) => number | string> = {
      installs: (s) => num(s.activity.installs.value),
      stars: (s) => num(s.activity.repoStars.value),
      "recent-change": (s) => num(s.activity.latestSkillChange.date ? Date.parse(s.activity.latestSkillChange.date) : null),
      name: (s) => s.id,
      "always-loaded-tokens": (s) => num(s.usage.alwaysLoaded.tokens, false),
    };
    rows.sort((a, b) => {
      const x = key[sort](a), y = key[sort](b);
      return x < y ? -1 : x > y ? 1 : a.id.localeCompare(b.id);
    });
    const pageSize = q.pageSize ?? 24, page = q.page ?? 1;
    return ok({ total: rows.length, page, pageSize, sort, snapshotRevision: parsed.snapshotRevision, items: rows.slice((page - 1) * pageSize, page * pageSize).map(toListItem) });
  }

  // ---------- getSkill ----------
  function getSkill(nameOrId: string) {
    const r = need(nameOrId);
    if (!r.ok) return r;
    const s = r.data;
    const sameRepo = skills.filter((x) => x.id !== s.id && x.identity.repository === s.identity.repository).map((x) => x.id);
    return ok({ skill: s, resolvedFrom: nameOrId === s.id ? null : nameOrId, siblings: sameRepo });
  }

  // ---------- searchRules ----------
  function searchRules(input: { query: string; ids?: string[]; limit?: number }) {
    const p = z.object({ query: z.string().min(1).max(200), ids: z.array(z.string()).max(50).optional(), limit: z.number().int().min(1).max(50).optional() }).safeParse(input);
    if (!p.success) return err("INVALID_INPUT", p.error.issues.map((i) => i.message).join("; "));
    let pool = skills;
    if (p.data.ids) {
      const res = p.data.ids.map(need);
      const bad = res.find((x) => !x.ok);
      if (bad && !bad.ok) return bad;
      pool = res.map((x) => (x as { ok: true; data: SkillRecord }).data);
    }
    const qs = words(p.data.query).map(stem);
    const hits: { id: string; ruleId: string; summary: string; anchor: SkillRecord["behaviour"]["rules"][number]["anchor"]; url: string; score: number }[] = [];
    for (const s of pool) for (const r of s.behaviour.rules) {
      const ws = new Set(words(r.summary).map(stem));
      const m = qs.filter((w) => ws.has(w)).length;
      if (m) hits.push({ id: s.id, ruleId: r.id, summary: r.summary, anchor: r.anchor, url: permalink(s, r.anchor.file, r.anchor.line), score: m / qs.length });
    }
    hits.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id) || a.ruleId.localeCompare(b.ruleId));
    const covered = pool.filter((s) => s.behaviour.rulesState === "summarised").length;
    return ok({ query: p.data.query, hits: hits.slice(0, p.data.limit ?? 20), searchedSkills: pool.length, skillsWithRules: covered, note: covered < pool.length ? `${pool.length - covered} of ${pool.length} skills have no summarised rules yet, so they cannot match.` : null });
  }

  // ---------- analyzeTask: Will it fire? ----------
  type Match = { id: string; verdict: "likely" | "possible"; score: number; matched: { term: string; from: "trigger" | "description"; via: "synonym" | null }[]; excludedBy: string | null };
  /** Trigger phrase: 2 + 2 per word. Description word: its rarity (idf), halved if it came from a synonym, x0.3 if it is a weak verb. */
  function scoreSkill(s: SkillRecord, t: { stems: Set<string>; own: Set<string> }): Match | null {
    const matched: Match["matched"] = [];
    let score = 0;
    const seen = new Set<string>();
    for (const tr of s.behaviour.triggers) {
      const ts = words(tr).map(stem);
      if (ts.length && ts.every((w) => t.stems.has(w))) {
        score += 2 + 2 * ts.length;
        matched.push({ term: tr, from: "trigger", via: ts.every((w) => t.own.has(w)) ? null : "synonym" });
        ts.forEach((w) => seen.add(w));
      }
    }
    for (const w of descStems.get(s.id) ?? []) {
      if (t.stems.has(w) && !seen.has(w)) {
        score += idf(w) * (t.own.has(w) ? 1 : 0.5) * (WEAK.has(w) ? 0.3 : 1);
        matched.push({ term: w, from: "description", via: t.own.has(w) ? null : "synonym" });
      }
    }
    if (!matched.length) return null;
    const strong = matched.filter((m) => m.from === "trigger" || !WEAK.has(m.term)).length;
    const excl = s.behaviour.exclusions.find((x) => words(x).map(stem).every((w) => t.stems.has(w)));
    const hasTrigger = matched.some((m) => m.from === "trigger");
    if (score < 3.5 || (strong < 2 && !hasTrigger)) return null; // not credible
    const verdict = score >= 5 && (hasTrigger || strong >= 2) ? "likely" : "possible";
    return { id: s.id, verdict, score: Math.round(score * 100) / 100, matched, excludedBy: excl ?? null };
  }
  function analyzeTask(input: z.input<typeof AnalyzeTaskInput>) {
    const p = AnalyzeTaskInput.safeParse(input);
    if (!p.success) return err("INVALID_INPUT", p.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
    const t = taskStems(p.data.task);
    const synonymNote = t.added.length ? `Added synonyms: ${t.added.join(", ")}.` : null;
    let kitIds: string[] | null = null;
    if (p.data.kit) {
      const k = normaliseKit(p.data.kit);
      if (!k.ok) return k;
      kitIds = k.data.ids;
    }
    const pool = kitIds ? kitIds.map((id) => byId.get(id)!) : skills;
    const all = pool.map((s) => scoreSkill(s, t)).filter((m): m is Match => !!m);
    const ranked = all.filter((m) => !m.excludedBy).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
    const credible = ranked;
    const fires = (kitIds ? credible : credible.filter((m) => m.verdict === "likely")).map((m) => m.id);
    const conflicts = conflictsAmong(fires);
    return ok({
      task: p.data.task,
      scope: kitIds ? "kit" : "catalogue",
      method: "Matches the task's words against each skill's published description and, for reviewed skills, editorial trigger phrases. Rare words count more. Deterministic, no model call, nothing sent anywhere. Agents decide with a model, so treat this as an estimate.",
      synonymNote,
      noCredibleMatch: credible.length === 0,
      matches: credible.slice(0, p.data.limit ?? 5),
      excluded: all.filter((m) => m.excludedBy).map((m) => ({ id: m.id, excludedBy: m.excludedBy })),
      notInKit: kitIds ? kitIds.filter((id) => !credible.some((m) => m.id === id)) : [],
      coActivation: fires.length > 1 ? { ids: fires, conflicts, note: kitIds ? "Every kit skill with a credible match may load for this task." : "Skills rated likely to fire together." } : null,
    });
  }

  // ---------- kit helpers ----------
  function normaliseKit(names: string[]): Result<{ ids: string[]; duplicates: { given: string; id: string }[] }> {
    const ids: string[] = [], duplicates: { given: string; id: string }[] = [];
    for (const n of names) {
      const r = need(n);
      if (!r.ok) return r;
      if (ids.includes(r.data.id)) duplicates.push({ given: n, id: r.data.id });
      else ids.push(r.data.id);
    }
    if (ids.length > MAX_KIT) return err("KIT_TOO_LARGE", `A kit holds ${MAX_KIT} skills. This one has ${ids.length} different skills.`, { max: MAX_KIT, ids });
    return ok({ ids, duplicates });
  }
  function conflictsAmong(ids: string[]) {
    const out: { ids: [string, string]; kind: string; summary: string; evidence: { id: string; url: string }[] }[] = [];
    for (const id of ids) for (const c of byId.get(id)!.behaviour.conflicts) {
      if (!ids.includes(c.with) || id > c.with) continue;
      out.push({ ids: [id, c.with], kind: c.kind, summary: c.summary, evidence: c.evidence.map((e) => ({ id: e.id, url: permalink(byId.get(e.id)!, e.anchor.file, e.anchor.line) })) });
    }
    return out;
  }

  // ---------- analyzeKit: Equilibrium ----------
  function analyzeKit(input: z.input<typeof KitInput>) {
    const p = KitInput.safeParse(input);
    if (!p.success) return err("INVALID_INPUT", p.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
    const k = normaliseKit(p.data.ids);
    if (!k.ok) return k;
    const budget = p.data.budgetTokens ?? budgetDefault;
    const kit = k.data.ids.map((id) => byId.get(id)!);
    const sum = (pick: (s: SkillRecord) => number | null) => {
      let known = 0; const unknown: string[] = [];
      for (const s of kit) { const v = pick(s); if (v === null) unknown.push(s.id); else known += v; }
      return { tokens: known, complete: unknown.length === 0, unknownIds: unknown };
    };
    const always = sum((s) => s.usage.alwaysLoaded.tokens);
    const onTrigger = sum((s) => s.usage.onTrigger.tokens);

    // reference files shared by content across skills are counted once
    const seenHash = new Map<string, string[]>();
    for (const s of kit) for (const f of s.contents.files) if (f.kind === "reference") seenHash.set(f.sha256, [...(seenHash.get(f.sha256) ?? []), `${s.id}/${f.path}`]);
    const sharedFiles = [...seenHash.entries()].filter(([, v]) => v.length > 1).map(([sha256, files]) => ({ sha256, files }));

    const perSkill = kit.map((s, i) => ({
      id: s.id,
      alwaysLoaded: s.usage.alwaysLoaded.tokens,
      onTrigger: s.usage.onTrigger.tokens,
      optionalReferences: s.usage.optionalReferences.tokens,
      incrementalAlwaysLoaded: s.usage.alwaysLoaded.tokens, // what adding this skill adds to every conversation
      runningAlwaysLoaded: kit.slice(0, i + 1).every((x) => x.usage.alwaysLoaded.tokens !== null) ? kit.slice(0, i + 1).reduce((a, x) => a + (x.usage.alwaysLoaded.tokens ?? 0), 0) : null,
      unknown: [s.usage.alwaysLoaded, s.usage.onTrigger, s.usage.optionalReferences].some((t) => t.tokens === null),
    }));
    const worst = always.tokens + onTrigger.tokens;
    const warnings: string[] = [];
    if (!kit.length) warnings.push("The kit is empty: nothing loads.");
    for (const d of k.data.duplicates) warnings.push(`"${d.given}" is the same skill as ${d.id}; counted once.`);
    if (!always.complete || !onTrigger.complete) warnings.push(`No token measurement for ${[...new Set([...always.unknownIds, ...onTrigger.unknownIds])].join(", ")}. Totals cover the rest only.`);
    if (worst > budget) warnings.push(`If every skill fires together, about ${worst} tokens load: over the ${budget} budget.`);
    for (const s of kit) if (s.contents.hooks.state !== "none-observed") warnings.push(`${s.id} ships a hook; it runs only in Claude Code.`);

    // pairs that compete for the same tasks: shared trigger phrases or many shared rare description words
    const overlaps: { ids: [string, string]; sharedTerms: string[] }[] = [];
    for (let i = 0; i < kit.length; i++) for (let j = i + 1; j < kit.length; j++) {
      const a = descStems.get(kit[i].id)!, b = descStems.get(kit[j].id)!;
      const shared = [...a].filter((w) => b.has(w) && idf(w) > 2.5).sort();
      if (shared.length >= 3) overlaps.push({ ids: [kit[i].id, kit[j].id], sharedTerms: shared });
    }
    return ok({
      ids: k.data.ids,
      slots: { used: kit.length, max: MAX_KIT, free: MAX_KIT - kit.length },
      budgetTokens: budget,
      alwaysLoaded: always,
      onTriggerIfAllFire: onTrigger,
      worstCaseTokens: { tokens: worst, complete: always.complete && onTrigger.complete, overBudget: worst > budget },
      perSkill,
      sharedFiles,
      conflicts: conflictsAmong(k.data.ids),
      overlaps,
      warnings,
      method: "Token counts are estimates (o200k_base tokenizer). alwaysLoaded is name + description; onTrigger is the SKILL.md body. Unknown counts are listed, never added as zero.",
    });
  }

  // ---------- scanStack ----------
  const STACK: { tech: string; match: RegExp; terms: string[] }[] = [
    { tech: "React", match: /^(react|react-dom)$/, terms: ["react"] },
    { tech: "Next.js", match: /^next$/, terms: ["next.js", "nextjs", "next"] },
    { tech: "GSAP", match: /^(gsap|@gsap\/react)$/, terms: ["gsap", "scrolltrigger"] },
    { tech: "Three.js", match: /^(three|@react-three\/fiber)$/, terms: ["three.js", "threejs", "webgl", "webgpu"] },
    { tech: "Tailwind CSS", match: /^tailwindcss$|^@tailwindcss\//, terms: ["tailwind"] },
    { tech: "Motion", match: /^(framer-motion|motion)$/, terms: ["framer", "motion"] },
    { tech: "Expo / React Native", match: /^(expo|react-native)$/, terms: ["expo", "react native"] },
    { tech: "Remotion", match: /^remotion$|^@remotion\//, terms: ["remotion"] },
    { tech: "Stripe", match: /^stripe$|^@stripe\//, terms: ["stripe"] },
    { tech: "Supabase", match: /^@supabase\//, terms: ["supabase"] },
    { tech: "Playwright", match: /^(playwright|@playwright\/test)$/, terms: ["playwright", "e2e"] },
    { tech: "Vue", match: /^vue$/, terms: ["vue"] },
    { tech: "Svelte", match: /^svelte$|^@sveltejs\//, terms: ["svelte"] },
    { tech: "Astro", match: /^astro$/, terms: ["astro"] },
    { tech: "AI SDK", match: /^ai$|^@ai-sdk\//, terms: ["ai sdk"] },
    { tech: "Turborepo", match: /^turbo$/, terms: ["turborepo"] },
    { tech: "Lenis", match: /^(lenis|@studio-freight\/lenis)$/, terms: ["lenis", "smooth scroll"] },
  ];
  function scanStack(input: { text: string; filename?: string }) {
    const p = z.object({ text: z.string().min(1).max(200_000), filename: z.string().max(200).optional() }).safeParse(input);
    if (!p.success) return err("INVALID_INPUT", "Paste a package.json, pubspec.yaml, requirements.txt or file list (up to 200 KB).");
    const names = new Map<string, string>(); // dependency -> where found
    const text = p.data.text;
    let format = "text";
    try {
      const j = JSON.parse(text);
      if (j && typeof j === "object") {
        format = "package.json";
        for (const sec of ["dependencies", "devDependencies", "peerDependencies"]) for (const n of Object.keys(j[sec] ?? {})) names.set(n, sec);
      }
    } catch { /* not JSON */ }
    const extra: { tech: string; evidence: string }[] = [];
    if (format === "text") {
      text.split(/\r?\n/).forEach((line, i) => {
        const l = line.trim();
        const m = /^["']?(@?[a-z0-9][\w./-]*)["']?\s*[:=@^~<>\s]/i.exec(l) ?? /^(@?[a-z0-9][\w./-]*)$/i.exec(l);
        if (m) names.set(m[1].toLowerCase(), `line ${i + 1}`);
        if (/^flutter:|sdk:\s*flutter/.test(l)) extra.push({ tech: "Flutter", evidence: `line ${i + 1}` });
        if (/\.tf$|^terraform\s*\{/.test(l)) extra.push({ tech: "Terraform", evidence: `line ${i + 1}` });
      });
    }
    const detected: { tech: string; evidence: string[] }[] = [];
    for (const st of STACK) {
      const hits = [...names.entries()].filter(([n]) => st.match.test(n)).map(([n, w]) => `${n} (${w})`);
      if (hits.length) detected.push({ tech: st.tech, evidence: hits });
    }
    for (const x of extra) if (!detected.some((d) => d.tech === x.tech)) detected.push({ tech: x.tech, evidence: [x.evidence] });
    const termsFor = (tech: string) => STACK.find((s) => s.tech === tech)?.terms ?? [tech.toLowerCase()];
    const suggestions = detected.flatMap((d) => {
      const terms = termsFor(d.tech);
      return skills
        .filter((s) => terms.some((t) => new RegExp(`(^|[^a-z])${t.replace(/[.+]/g, "\\$&")}([^a-z]|$)`, "i").test(`${s.id.replace(/-/g, " ")} ${s.behaviour.description}`)))
        .map((s) => ({ id: s.id, because: d.tech, installs: s.activity.installs.value }));
    });
    const unique = new Map<string, { id: string; because: string[]; installs: number | null }>();
    for (const sg of suggestions) {
      const u = unique.get(sg.id) ?? { id: sg.id, because: [], installs: sg.installs };
      if (!u.because.includes(sg.because)) u.because.push(sg.because);
      unique.set(sg.id, u);
    }
    return ok({
      format, dependencyCount: names.size, detected,
      suggestions: [...unique.values()].sort((a, b) => b.because.length - a.because.length || (b.installs ?? -1) - (a.installs ?? -1) || a.id.localeCompare(b.id)).slice(0, 12),
      privacy: "Parsed in this process only. The text is not stored or sent anywhere.",
    });
  }

  // ---------- buildInstallPlan ----------
  const quote = (s: string, shell: "posix" | "powershell") =>
    shell === "posix" ? (/^[A-Za-z0-9@%+=:,./_-]+$/.test(s) ? s : `'${s.replace(/'/g, `'\\''`)}'`)
      : /^[A-Za-z0-9@%+=:,./_-]+$/.test(s) ? s : `'${s.replace(/'/g, "''")}'`;
  function buildInstallPlan(input: z.input<typeof InstallPlanInput>) {
    const raw = input as { shell?: string; agent?: string };
    if (raw && typeof raw.shell === "string" && !["posix", "powershell"].includes(raw.shell)) return err("UNSUPPORTED_SHELL", `Shell "${raw.shell}" is not supported. Use posix or powershell.`);
    if (raw && typeof raw.agent === "string" && !AgentId.options.includes(raw.agent as AgentId)) return err("UNSUPPORTED_AGENT", `Agent "${raw.agent}" is not supported. Use ${AgentId.options.join(", ")}.`);
    const p = InstallPlanInput.safeParse(input);
    if (!p.success) return err("INVALID_INPUT", p.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
    const k = normaliseKit(p.data.ids);
    if (!k.ok) return k;
    const shell = p.data.shell ?? "posix", scope = p.data.scope ?? "project", agent = p.data.agent;
    type Step = { kind: "shell"; shell: "posix" | "powershell"; command: string; ids: string[]; status: string } | { kind: "claude-code-slash"; commands: string[]; ids: string[]; status: string };
    const cli = new Map<string, { names: string[]; ids: string[]; statuses: string[] }>();
    const slash: Step[] = [];
    const warnings: string[] = [];
    for (const id of k.data.ids) {
      const s = byId.get(id)!;
      const routes = s.install.routes.filter((r) => r.agent === agent && r.status !== "unsupported");
      // the maker's own plugin route comes first in Claude Code, then the skills CLI
      const route = routes.find((r) => r.method === "claude-plugin") ?? routes.find((r) => r.method === "skills-cli");
      if (!route) return err("NO_ROUTE", `No install route for ${id} in ${agent}.`, { id, agent });
      for (const w of route.warnings) warnings.push(`${id}: ${w}`);
      if (route.method === "skills-cli") {
        const g = cli.get(route.identifier) ?? { names: [], ids: [], statuses: [] };
        g.names.push(String(route.args.skill)); g.ids.push(id); g.statuses.push(route.status);
        cli.set(route.identifier, g);
      } else {
        const lines = (route.command ?? "").split("\n").map((x) => (scope === "global" ? x : x));
        slash.push({ kind: "claude-code-slash", commands: lines, ids: [id], status: route.status });
      }
    }
    const steps: Step[] = [];
    for (const [repo, g] of [...cli.entries()].sort(([a], [b]) => a.localeCompare(b))) {
      const parts = ["npx", "skills", "add", quote(repo, shell), ...g.names.flatMap((n) => ["--skill", quote(n, shell)]), "-a", agent, ...(scope === "global" ? ["-g"] : [])];
      steps.push({ kind: "shell", shell, command: parts.join(" "), ids: g.ids, status: g.statuses.every((x) => x === "tested") ? "tested" : "documented" });
    }
    // merge marketplace adds so each runs once
    if (slash.length) {
      const adds = new Set<string>(), installs: string[] = [], ids: string[] = [];
      for (const s of slash) if (s.kind === "claude-code-slash") { for (const c of s.commands) (c.startsWith("/plugin marketplace add") ? adds.add(c) : installs.push(c)); ids.push(...s.ids); }
      steps.push({ kind: "claude-code-slash", commands: [...adds, ...installs], ids, status: slash.every((s) => s.status === "tested") ? "tested" : "documented" });
      if (scope === "global") warnings.push("Claude Code plugins install for your user; the scope option applies to the skills CLI steps only.");
    }
    if (cli.size && slash.length) warnings.push("Mixed installers: run the shell command in a terminal and the slash commands inside Claude Code.");
    for (const d of k.data.duplicates) warnings.push(`"${d.given}" is the same skill as ${d.id}; installed once.`);
    return ok({
      agent, shell, scope, steps, warnings: [...new Set(warnings)],
      prerequisites: cli.size ? ["Node.js 22.20 or newer"] : [],
      note: "Loadout never runs these commands. Copy and run them yourself after reading what each skill contains.",
      targetFolder: agent === "claude-code" ? (scope === "global" ? "~/.claude/skills/" : ".claude/skills/") : scope === "global" ? "~/.agents/skills/" : ".agents/skills/",
    });
  }

  // ---------- compareSkills ----------
  function compareSkills(input: { ids: string[] }) {
    const p = z.object({ ids: z.array(z.string()).min(2).max(4) }).safeParse(input);
    if (!p.success) return err("INVALID_INPUT", "Compare 2 to 4 skills.");
    const k = normaliseKit(p.data.ids);
    if (!k.ok) return k;
    if (k.data.ids.length < 2) return err("DUPLICATE_IN_KIT", "These names are the same skill.", { ids: k.data.ids });
    const ss = k.data.ids.map((id) => byId.get(id)!);
    const sharedTriggers = ss.map((s) => new Set(s.behaviour.triggers.map((t) => t.toLowerCase()))).reduce((a, b) => new Set([...a].filter((x) => b.has(x))));
    return ok({
      ids: k.data.ids,
      rows: ss.map((s) => ({
        id: s.id, maker: s.identity.maker.name, licence: s.identity.licence.spdx,
        installs: s.activity.installs, repoStars: s.activity.repoStars,
        alwaysLoaded: s.usage.alwaysLoaded.tokens, onTrigger: s.usage.onTrigger.tokens, optionalReferences: s.usage.optionalReferences.tokens,
        trust: trustSummary(s), scripts: s.contents.scripts.state, hooks: s.contents.hooks.state, network: s.contents.network.state,
        agents: s.discovery.agents, latestSkillChange: s.activity.latestSkillChange.date, rules: s.behaviour.rules.length, rulesState: s.behaviour.rulesState,
      })),
      sharedTriggers: [...sharedTriggers],
      conflicts: conflictsAmong(k.data.ids),
    });
  }

  // ---------- getExamples ----------
  function getExamples(nameOrId: string) {
    const r = need(nameOrId);
    if (!r.ok) return r;
    const s = r.data;
    return ok({
      id: s.id,
      kind: "demonstration",
      label: "Written by a person to show when this skill should and should not fire. Not a recorded agent run.",
      examples: s.behaviour.examples.map((ex) => {
        const run = analyzeTask({ task: ex.task, kit: [s.id] });
        const m = run.ok ? run.data.matches.find((x) => x.id === s.id) : undefined;
        const predicted = m ? (m.verdict === "likely" ? "fire" : "maybe") : "not-fire";
        return { ...ex, matcher: { predicted, agrees: predicted === ex.expect || (ex.expect === "maybe" && predicted !== "fire") || (ex.expect === "fire" && predicted === "maybe") ? true : false } };
      }),
      note: s.behaviour.examples.length ? null : "No examples written for this skill yet.",
    });
  }

  // ---------- related / collection order (Porcelain, Herbarium) ----------
  function getRelated(nameOrId: string) {
    const r = need(nameOrId);
    if (!r.ok) return r;
    const s = r.data;
    return ok({
      id: s.id,
      editorial: s.discovery.related,
      sameRepository: skills.filter((x) => x.id !== s.id && x.identity.repository === s.identity.repository).map((x) => x.id),
      sameMaker: skills.filter((x) => x.id !== s.id && x.identity.maker.name === s.identity.maker.name && x.identity.repository !== s.identity.repository).map((x) => x.id),
      conflicts: s.behaviour.conflicts.map((c) => ({ id: c.with, kind: c.kind, summary: c.summary })),
    });
  }
  /** Stable order for a collection view: domain, then first listed (unknown last), then id. */
  function collectionOrder() {
    const t = (s: SkillRecord) => s.activity.firstListed.value ?? "9999";
    return ok(skills.slice().sort((a, b) => a.discovery.domain.localeCompare(b.discovery.domain) || t(a).localeCompare(t(b)) || a.id.localeCompare(b.id)).map((s, i) => ({ index: i, id: s.id, domain: s.discovery.domain, contentRevision: s.contentRevision })));
  }

  return {
    snapshotRevision: parsed.snapshotRevision,
    generatedAt: parsed.generatedAt,
    size: skills.length,
    resolveId, listSkills, getSkill, searchRules, compareSkills, analyzeTask, analyzeKit, scanStack, buildInstallPlan, getExamples, getRelated, collectionOrder,
  };
}
export type Loadout = ReturnType<typeof createLoadout>;

/** One entry point for every interface (route handlers, MCP, tests), so they cannot drift. */
export const OPERATIONS = ["listSkills", "getSkill", "searchRules", "compareSkills", "analyzeTask", "analyzeKit", "scanStack", "buildInstallPlan", "getExamples", "getRelated", "collectionOrder"] as const;
export type Operation = (typeof OPERATIONS)[number];
export function dispatch(l: Loadout, op: string, input: unknown): Result<unknown> {
  const i = (input ?? {}) as Record<string, unknown>;
  switch (op) {
    case "listSkills": return l.listSkills(i);
    case "getSkill": return l.getSkill(String(i.id ?? ""));
    case "searchRules": return l.searchRules(i as { query: string });
    case "compareSkills": return l.compareSkills(i as { ids: string[] });
    case "analyzeTask": return l.analyzeTask(i as { task: string });
    case "analyzeKit": return l.analyzeKit(i as { ids: string[] });
    case "scanStack": return l.scanStack(i as { text: string });
    case "buildInstallPlan": return l.buildInstallPlan(i as { ids: string[]; agent: AgentId });
    case "getExamples": return l.getExamples(String(i.id ?? ""));
    case "getRelated": return l.getRelated(String(i.id ?? ""));
    case "collectionOrder": return l.collectionOrder();
    default: return err("INVALID_INPUT", `Unknown operation "${op}".`);
  }
}
