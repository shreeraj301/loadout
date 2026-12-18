// Server-only. Builds catalog.json, evidence.json, candidates.json and a gap list
// from the editorial files, the skills.sh snapshot and the git cache.
// Deterministic: the same inputs give the same revisions. Fetch times are kept
// in the record but left out of every revision hash.
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join, dirname, basename } from "node:path";
import { createHash } from "node:crypto";
import type { SkillRecord, Evidence, Candidate, Catalog, AgentId } from "../../contracts/index.js";
import { SCHEMA_VERSION } from "../../contracts/index.js";
import { ensureRepo, materialise, head, pathLog, firstCommit, repoDir } from "./git.js";
import { analyzeSkill, indexRepo, locate, detectLicence, TOKENIZER } from "./analyze.js";

type Approved = { approvedOn: string; approvedBy: string; note: string; entries: ApprovedEntry[] };
type ApprovedEntry = { listed: string; name: string; pick: "Yes" | "Maybe" | "Cut"; domain: string; maker: string; makerKind: "company" | "individual" | "owner"; summary: string; note: string | null; id: string; aliases?: string[] };
type Loc = { repo: string; path: string; movedFrom?: string };
type DeepRule = { id: string; summary: string; file: string; line: number; expect: string };
type Deep = {
  reviewedOn: string;
  skills: Record<string, { related: { id: string; reason: string }[]; triggers: string[]; exclusions: string[]; rules: DeepRule[]; examples: SkillRecord["behaviour"]["examples"] }>;
  conflicts: { ids: [string, string]; kind: "competing-workflow" | "contradiction"; summary: string; evidence: { id: string; file: string; line: number; expect: string }[]; note: string }[];
  alternatives: { "removed-upstream": Record<string, { candidate: string; repo: string; reason: string }> };
};
type SkillsShSnapshot = {
  retrievedAt: string;
  skills: Record<string, { installsDisplayed: string; installs: number; repoStarsDisplayed: string; repoStars: number; firstSeen: string; audits: { provider: string; slug: string; status: "pass" | "warn" | "fail" | null; date: string | null; risk: string | null; issueCodes: string[] }[] }>;
};
type InstallTests = { tests: { id: string; agent: AgentId; method: "skills-cli" | "claude-plugin"; result: "pass" | "fail"; ranAt: string; cliVersion: string | null; note: string }[] };

export type Provider = "github" | "skills.sh";
export type BuildOptions = {
  root: string; // package root
  cacheDir: string; // git cache, one folder per repo (owner_repo)
  offline: boolean; // use the cache as is, no network
  now: string; // ISO timestamp of this run
  fail?: Partial<Record<Provider, true | string[]>>; // simulate outages: whole provider, or listed repos / skill ids
  previous?: { catalog: Catalog; evidence: Evidence[] } | null;
  only?: string[]; // build just these ids (tests)
  skillsShMaxAgeDays?: number; // older snapshots are marked stale (default 8)
};
export type Gap = { id: string; kind: string; detail: string; severity: "high" | "medium" | "low" };
export type BuildResult = { catalog: Catalog; evidence: Evidence[]; candidates: Candidate[]; gaps: Gap[]; log: string[] };

const readJson = <T>(p: string): T => JSON.parse(readFileSync(p, "utf8")) as T;

/** Stable JSON: sorted keys, fetch times dropped. */
function canonical(v: unknown): string {
  const DROP = new Set(["retrievedAt", "lastAttempt", "recordRevision", "generatedAt"]);
  const walk = (x: unknown): unknown => {
    if (Array.isArray(x)) return x.map(walk);
    if (x && typeof x === "object") {
      const o: Record<string, unknown> = {};
      for (const k of Object.keys(x as object).sort()) if (!DROP.has(k)) o[k] = walk((x as Record<string, unknown>)[k]);
      return o;
    }
    return x;
  };
  return JSON.stringify(walk(v));
}
export const revisionOf = (v: unknown) => createHash("sha256").update(canonical(v)).digest("hex").slice(0, 16);

export function latestSnapshot(root: string): { file: string; data: SkillsShSnapshot } | null {
  const dir = join(root, "data/sources");
  if (!existsSync(dir)) return null;
  const files = readdirSync(dir).filter((f) => /^skills-sh-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
  if (!files.length) return null;
  const file = files[files.length - 1];
  return { file, data: readJson<SkillsShSnapshot>(join(dir, file)) };
}

const failed = (opt: BuildOptions, p: Provider, key: string) => {
  const f = opt.fail?.[p];
  return f === true || (Array.isArray(f) && f.includes(key));
};

const shQuote = (s: string) => (/^[A-Za-z0-9@%+=:,./_-]+$/.test(s) ? s : `'${s.replace(/'/g, `'\\''`)}'`);

export async function build(opt: BuildOptions): Promise<BuildResult> {
  const log: string[] = [];
  const gaps: Gap[] = [];
  const ed = join(opt.root, "data/editorial");
  const approved = readJson<Approved>(join(ed, "approved.json"));
  const locations = readJson<{ locations: Record<string, Loc> }>(join(ed, "locations.json")).locations;
  const deep = readJson<Deep>(join(ed, "deep.json"));
  const installTests = existsSync(join(ed, "install-tests.json")) ? readJson<InstallTests>(join(ed, "install-tests.json")) : { tests: [] };
  const snap = latestSnapshot(opt.root);
  const prevById = new Map((opt.previous?.catalog.skills ?? []).map((s) => [s.id, s]));
  const prevEvidence = new Map((opt.previous?.evidence ?? []).map((e) => [e.id, e]));

  const evidence = new Map<string, Evidence>();
  const addEv = (e: Evidence) => {
    evidence.set(e.id, e);
    return e.id;
  };

  addEv({ id: "editorial:approved", kind: "editorial", url: "data/editorial/approved.json", retrievedAt: `${approved.approvedOn}T00:00:00.000Z`, commit: null, note: `${approved.approvedBy}: ${approved.note}` });
  addEv({ id: "editorial:deep", kind: "editorial", url: "data/editorial/deep.json", retrievedAt: `${deep.reviewedOn}T00:00:00.000Z`, commit: null, note: "Rule summaries, triggers, exclusions and examples written by a person for fully reviewed skills." });
  const CLI_DOC = addEv({ id: "doc:skills-cli", kind: "documentation", url: "https://github.com/vercel-labs/skills/blob/c111b3219d365f6ccd83cb3df58c56d39c9f111e/docs/commands.md", retrievedAt: "2026-12-18T00:00:00.000Z", commit: "c111b3219d365f6ccd83cb3df58c56d39c9f111e", note: "skills add flags: --skill, -a/--agent, -g, -y." });
  const AGENTS_DOC = addEv({ id: "doc:skills-cli-agents", kind: "documentation", url: "https://github.com/vercel-labs/skills/blob/c111b3219d365f6ccd83cb3df58c56d39c9f111e/docs/agents.md", retrievedAt: "2026-12-18T00:00:00.000Z", commit: "c111b3219d365f6ccd83cb3df58c56d39c9f111e", note: "Agent ids and folders: claude-code .claude/skills; codex and cursor .agents/skills. Hooks run only in Claude Code, Cline and Kiro." });

  const INSTALL_EV = installTests.tests.length ? addEv({ id: "editorial:install-tests", kind: "editorial", url: "data/editorial/install-tests.json", retrievedAt: "2026-12-18T00:00:00.000Z", commit: null, note: "Real installs in an isolated temporary folder with the skills CLI." }) : null;
  const skillsShOk = !!snap && !failed(opt, "skills.sh", "*") && opt.fail?.["skills.sh"] !== true;
  if (!snap) gaps.push({ id: "*", kind: "skills.sh-missing", detail: "No skills.sh snapshot in data/sources.", severity: "high" });
  if (snap && skillsShOk) log.push(`skills.sh: using ${snap.file}`);
  if (opt.fail?.["skills.sh"] === true) log.push("skills.sh: refresh failed (simulated); keeping last good values as stale");

  const repoState = new Map<string, { ok: boolean; error: string | null; commit?: string; date?: string; index?: ReturnType<typeof indexRepo> }>();
  const listed = approved.entries.filter((e) => e.pick === "Yes" && (!opt.only || opt.only.includes(e.id)));
  const maybes = approved.entries.filter((e) => e.pick === "Maybe" && (!opt.only || opt.only.includes(e.id)));

  async function repo(r: string) {
    if (repoState.has(r)) return repoState.get(r)!;
    let st: { ok: boolean; error: string | null; commit?: string; date?: string; index?: ReturnType<typeof indexRepo> };
    if (failed(opt, "github", r) || opt.fail?.github === true) {
      st = { ok: false, error: "refresh failed (simulated outage)" };
    } else {
      const res = await ensureRepo(opt.cacheDir, r, opt.offline);
      if (res.error) st = { ok: false, error: res.error };
      else {
        const h = await head(res.dir);
        st = { ok: true, error: null, ...h, index: indexRepo(res.dir) };
      }
    }
    repoState.set(r, st);
    if (!st.ok) log.push(`github ${r}: ${st.error}`);
    return st;
  }

  const records: SkillRecord[] = [];
  const candidates: Candidate[] = [];

  for (const e of [...listed, ...maybes]) {
    const loc = locations[e.id];
    const isMaybe = e.pick === "Maybe";
    if (!loc) {
      const alt = deep.alternatives["removed-upstream"][e.id];
      candidates.push({
        id: e.id, listedAs: e.listed, pick: e.pick as "Yes" | "Maybe", status: "removed-upstream",
        reason: "No SKILL.md with this name or folder exists at the source's current commit. Not published until Shreeraj decides.",
        domain: e.domain, maker: e.maker, summary: e.summary, repository: e.listed.split("/").slice(0, 2).join("/"), skillPath: null, commit: null,
        possibleSuccessor: alt ? { id: alt.candidate, repository: alt.repo, reason: alt.reason } : null, checkedAt: approved.approvedOn,
      });
      if (!isMaybe) gaps.push({ id: e.id, kind: "removed-upstream", detail: `Approved as Yes but gone at the source (${e.listed}).${alt ? ` Possible successor: ${alt.candidate}.` : ""}`, severity: "medium" });
      continue;
    }

    const st = await repo(loc.repo);
    const prev = prevById.get(e.id);
    if (isMaybe) {
      candidates.push({
        id: e.id, listedAs: e.listed, pick: "Maybe", status: "candidate", reason: "Marked Maybe on the approved seed sheet. Kept out of the public catalogue.",
        domain: e.domain, maker: e.maker, summary: e.summary, repository: loc.repo, skillPath: loc.path, commit: st.ok ? st.commit! : null, possibleSuccessor: null, checkedAt: approved.approvedOn,
      });
      continue;
    }

    if (!st.ok && !prev) {
      gaps.push({ id: e.id, kind: "source-unreachable", detail: `GitHub refresh failed and there is no earlier record: ${st.error}`, severity: "high" });
      continue;
    }

    // ---------- GitHub side: identity, contents, usage, behaviour text, git activity
    let gh: Pick<SkillRecord, "identity" | "contents" | "usage"> & { description: string; changelog: SkillRecord["activity"]["changelog"]; latest: SkillRecord["activity"]["latestSkillChange"]; first: SkillRecord["activity"]["firstSkillCommit"]; contentHash: string; bodyLines: string[]; hasHooks: boolean } ;
    let ghFresh = st.ok;
    let ghError: string | null = st.ok ? null : st.error;
    if (st.ok) {
      const dir = repoDir(opt.cacheDir, loc.repo);
      let found = locate(st.index!, e.name, loc.path);
      if (!found) {
        // pinned folder may need materialising first (sparse checkout)
        await materialise(dir, [dirname(loc.path)]);
        found = locate(indexRepo(dir), e.name, loc.path);
      }
      if (!found) {
        if (prev) { ghFresh = false; ghError = "SKILL.md not found at the current commit"; }
        else {
          gaps.push({ id: e.id, kind: "removed-upstream", detail: `SKILL.md for ${e.name} not found in ${loc.repo}@${st.commit!.slice(0, 7)}`, severity: "medium" });
          continue;
        }
      }
      if (found && ghFresh) {
        if (found.path !== loc.path) log.push(`${e.id}: path moved ${loc.path} -> ${found.path} (matched by ${found.matchedBy})`);
        await materialise(dir, [dirname(found.path)]);
        const a = analyzeSkill(dir, found.path);
        const lic = detectLicence(dir, found.path, a.licenceField);
        const skillDir = dirname(found.path);
        const logEntries = await pathLog(dir, skillDir === "." ? found.path : skillDir);
        const first = await firstCommit(dir, skillDir === "." ? found.path : skillDir);
        const gitEv = addEv({ id: `git:${loc.repo}@${st.commit!.slice(0, 12)}`, kind: "git", url: `https://github.com/${loc.repo}/tree/${st.commit}`, retrievedAt: opt.now, commit: st.commit!, note: null });
        const refFiles = a.tokens.referenceFiles;
        gh = {
          identity: {
            maker: { name: e.maker, url: `https://github.com/${loc.repo.split("/")[0]}`, kind: e.makerKind },
            repository: loc.repo,
            repositoryUrl: `https://github.com/${loc.repo}`,
            skillPath: found.path,
            declaredName: a.declaredName,
            declaredVersion: a.declaredVersion,
            commit: st.commit!,
            commitDate: st.date!,
            licence: lic,
            movedFrom: loc.movedFrom ?? null,
          },
          contents: {
            files: a.files.map((f) => ({ path: f.path, kind: f.kind, bytes: f.bytes, sha256: f.sha256 })),
            fileCount: a.files.length,
            scripts: { ...a.scripts, evidence: a.scripts.evidence.map((x) => ({ ...x, commit: st.commit! })) },
            hooks: { ...a.hooks, evidence: a.hooks.evidence.map((x) => ({ ...x, commit: st.commit! })) },
            shell: { ...a.shell, evidence: a.shell.evidence.map((x) => ({ ...x, commit: st.commit! })) },
            network: { ...a.network, evidence: a.network.evidence.map((x) => ({ ...x, commit: st.commit! })) },
          },
          usage: {
            alwaysLoaded: { tokens: a.tokens.alwaysLoaded, estimate: true, files: ["SKILL.md (name + description)"], reason: null },
            onTrigger: { tokens: a.tokens.onTrigger, estimate: true, files: ["SKILL.md (body)"], reason: null },
            optionalReferences: refFiles.length
              ? { tokens: a.tokens.optionalReferences, estimate: true, files: refFiles, reason: "Upper bound: the agent reads these only when the instructions send it there." }
              : { tokens: 0, estimate: true, files: [], reason: "No reference text files in the skill folder." },
            method: "alwaysLoaded = frontmatter name and description (what agents keep in context to decide when to fire). onTrigger = SKILL.md body. optionalReferences = other .md/.txt files in the skill folder. Scripts, assets and config are not counted: they run or are read on demand.",
            tokenizer: TOKENIZER,
            uncertainty: "Counted with an OpenAI tokenizer, not Claude's. Use for comparing skills, not as an exact bill.",
          },
          description: a.description,
          changelog: logEntries.map((c) => ({ date: c.date, commit: c.commit, summary: c.subject.slice(0, 160), kind: "skill" as const })),
          latest: logEntries[0] ? { date: logEntries[0].date, commit: logEntries[0].commit, source: { ref: gitEv } } : { date: null, commit: null, source: null },
          first: first ? { date: first.date, commit: first.commit, source: { ref: gitEv } } : { date: null, commit: null, source: null },
          contentHash: a.contentHash,
          bodyLines: a.bodyLines,
          hasHooks: a.hooks.state !== "none-observed",
        };
        if (!lic.spdx) gaps.push({ id: e.id, kind: "licence-unknown", detail: lic.reason ?? "unknown", severity: "low" });
      }
    }
    if (!ghFresh) {
      if (!prev) { gaps.push({ id: e.id, kind: "source-unreachable", detail: ghError ?? "unknown", severity: "high" }); continue; }
      for (const id of prev.evidence) { const pe = prevEvidence.get(id); if (pe && pe.kind === "git") evidence.set(id, pe); }
      gh = {
        identity: prev.identity, contents: prev.contents, usage: prev.usage, description: prev.behaviour.description,
        changelog: prev.activity.changelog, latest: prev.activity.latestSkillChange, first: prev.activity.firstSkillCommit,
        contentHash: prev.contentRevision, bodyLines: [], hasHooks: prev.contents.hooks.state !== "none-observed",
      };
    }
    gh = gh!;

    // ---------- skills.sh side: installs, stars, first listed, audits
    const ssKey = e.listed;
    const ss = snap?.data.skills[ssKey];
    let activity: Pick<SkillRecord["activity"], "installs" | "repoStars" | "firstListed">;
    let trust: SkillRecord["trust"];
    let ssState: "ok" | "stale" | "unlisted";
    let ssRetrieved: string | null = null;
    const ssFailed = !skillsShOk || failed(opt, "skills.sh", e.id);
    if (!ssFailed && ss) {
      ssState = "ok";
      ssRetrieved = snap!.data.retrievedAt;
      const pageEv = addEv({ id: `skills.sh:${ssKey}@${snap!.file.slice(10, 20)}`, kind: "skills.sh-page", url: `https://skills.sh/${ssKey}`, retrievedAt: ssRetrieved, commit: null, note: `Installs shown as ${ss.installsDisplayed}, repository stars as ${ss.repoStarsDisplayed}.` });
      const m = (value: number, unit: string, definition: string, window: string) => ({ value, unit, definition, window, state: "ok" as const, reason: "Rounded as displayed on the page.", retrievedAt: ssRetrieved, source: { ref: pageEv } });
      activity = {
        installs: m(ss.installs, "installs", "Installs counted by skills.sh for this skill.", "all-time"),
        repoStars: m(ss.repoStars, "stars", "GitHub stars of the whole repository, as shown on skills.sh. Not per skill.", "current"),
        firstListed: { value: ss.firstSeen, precision: "day", state: "ok", reason: null, source: { ref: pageEv } },
      };
      trust = {
        state: "ok",
        checks: ss.audits.map((au) => {
          const evId = addEv({ id: `skills.sh-audit:${ssKey}:${au.slug}@${snap!.file.slice(10, 20)}`, kind: "skills.sh-audit", url: `https://skills.sh/${ssKey}/security/${au.slug}`, retrievedAt: ssRetrieved!, commit: null, note: `${au.provider}: ${au.status ?? "no result"}${au.risk ? `, ${au.risk}` : ""}${au.issueCodes.length ? `, ${au.issueCodes.join(" ")}` : ""}` });
          return { provider: au.provider, status: au.status, risk: au.risk, scope: "skill" as const, checkedRevision: null, date: au.date, issueCodes: au.issueCodes, reportUrl: `https://skills.sh/${ssKey}/security/${au.slug}`, source: { ref: evId } };
        }),
        note: "Third-party scans reported by skills.sh. They do not say which commit they scanned.",
      };
      const ageDays = (Date.parse(opt.now) - Date.parse(ssRetrieved)) / 86_400_000;
      const maxAge = opt.skillsShMaxAgeDays ?? 8;
      if (ageDays > maxAge) {
        ssState = "stale";
        const why = `The skills.sh snapshot is ${Math.floor(ageDays)} days old (limit ${maxAge}). Add a newer one to data/sources.`;
        activity = {
          installs: { ...activity.installs, state: "stale", reason: why },
          repoStars: { ...activity.repoStars, state: "stale", reason: why },
          firstListed: activity.firstListed,
        };
        trust = { ...trust, state: "stale", note: why };
      }
    } else if (ssFailed && prev && prev.freshness.find((f) => f.provider === "skills.sh")?.state !== "unlisted") {
      ssState = "stale";
      ssRetrieved = prev.freshness.find((f) => f.provider === "skills.sh")?.retrievedAt ?? null;
      const stale = <T extends { state: string; reason: string | null }>(x: T): T => ({ ...x, state: "stale", reason: "Last good value kept: the latest skills.sh refresh failed." });
      activity = { installs: stale(prev.activity.installs), repoStars: stale(prev.activity.repoStars), firstListed: stale(prev.activity.firstListed) };
      trust = { ...prev.trust, state: "stale", note: "Last good audit results kept: the latest skills.sh refresh failed." };
      for (const id of prev.evidence) { const pe = prevEvidence.get(id); if (pe && pe.kind.startsWith("skills.sh")) evidence.set(id, pe); }
    } else if (ssFailed && prev) {
      // was unlisted last time: keep saying so, and mark the check itself stale
      ssState = "stale";
      ssRetrieved = prev.freshness.find((f) => f.provider === "skills.sh")?.retrievedAt ?? null;
      activity = { installs: prev.activity.installs, repoStars: prev.activity.repoStars, firstListed: prev.activity.firstListed };
      trust = prev.trust;
    } else {
      const reason = ssFailed ? "skills.sh refresh failed and there is no earlier value." : "skills.sh does not list this skill.";
      ssState = ssFailed ? "stale" : "unlisted";
      const none = (unit: string, definition: string, window: string) => ({ value: null, unit, definition, window, state: (ssFailed ? "unavailable" : "unlisted") as "unavailable" | "unlisted", reason, retrievedAt: null, source: null });
      activity = {
        installs: none("installs", "Installs counted by skills.sh for this skill.", "all-time"),
        repoStars: none("stars", "GitHub stars of the whole repository, as shown on skills.sh. Not per skill.", "current"),
        firstListed: { value: null, precision: null, state: ssFailed ? "unavailable" : "unlisted", reason, source: null },
      };
      trust = { state: ssFailed ? "stale" : "unlisted", checks: [], note: ssFailed ? reason : "No third-party audit: skills.sh does not list this skill. Absence of a check is not a pass." };
      if (!ssFailed) gaps.push({ id: e.id, kind: "unlisted-on-skills.sh", detail: "Installs, stars, first-listed date and audits are unknown.", severity: "low" });
    }

    // ---------- editorial: rules, triggers, related, conflicts
    const d = deep.skills[e.id];
    const commit = gh.identity.commit;
    const rules: SkillRecord["behaviour"]["rules"] = [];
    if (d) {
      for (const r of d.rules) {
        if (!gh.bodyLines.length) { // stale source: keep last verified rules
          const pr = prev?.behaviour.rules.find((x) => x.id === r.id);
          if (pr) rules.push(pr);
          continue;
        }
        let line = r.line;
        if (!(gh.bodyLines[line - 1] ?? "").includes(r.expect)) {
          const idx = gh.bodyLines.findIndex((l) => l.includes(r.expect));
          if (idx < 0) { gaps.push({ id: e.id, kind: "rule-anchor-lost", detail: `${r.id}: "${r.expect}" not found in SKILL.md@${commit.slice(0, 7)}`, severity: "medium" }); continue; }
          log.push(`${e.id}: rule ${r.id} moved from line ${line} to ${idx + 1}`);
          line = idx + 1;
        }
        rules.push({ id: r.id, summary: r.summary, anchor: { file: r.file, line, commit } });
      }
    }
    const conflicts: SkillRecord["behaviour"]["conflicts"] = deep.conflicts
      .filter((c) => c.ids.includes(e.id))
      .map((c) => ({ with: c.ids.find((x) => x !== e.id)!, kind: c.kind, summary: c.summary, evidence: c.evidence.map((ev) => ({ id: ev.id, anchor: { file: ev.file, line: ev.line, commit: ev.id === e.id ? commit : "" } })) }));

    // ---------- install routes
    const routes: SkillRecord["install"]["routes"] = [];
    const agents: AgentId[] = ["claude-code", "codex", "cursor"];
    for (const agent of agents) {
      const tested = installTests.tests.find((t) => t.id === e.id && t.agent === agent && t.method === "skills-cli" && t.result === "pass");
      const warnings: string[] = [];
      if (gh.hasHooks && agent !== "claude-code") warnings.push("This skill ships a hook. The skills CLI says hooks run only in Claude Code, Cline and Kiro, so it will not run here.");
      if (gh.contents.scripts.state !== "none-observed") warnings.push("Ships scripts the agent may run. Read them before installing.");
      routes.push({
        agent, method: "skills-cli", prerequisites: ["Node.js 22.20 or newer"], identifier: gh.identity.repository,
        args: { skill: gh.identity.declaredName, agent },
        command: `npx skills add ${shQuote(gh.identity.repository)} --skill ${shQuote(gh.identity.declaredName)} -a ${agent}`,
        status: tested ? "tested" : "documented", warnings, reason: tested ? `Installed into an empty folder on ${tested.ranAt.slice(0, 10)}: ${tested.note}` : "Follows the skills CLI docs; not run for this skill.",
        source: { ref: tested && INSTALL_EV ? INSTALL_EV : CLI_DOC },
      });
    }
    if (e.makerKind === "owner" && gh.identity.repository === "shreeraj301/claude-skills") {
      const plugin = gh.identity.skillPath.split("/")[1];
      const tested = installTests.tests.find((t) => t.id === e.id && t.method === "claude-plugin" && t.result === "pass");
      routes.push({
        agent: "claude-code", method: "claude-plugin", prerequisites: ["Claude Code with plugin support"], identifier: `${plugin}@claude-skills`,
        args: { marketplace: "shreeraj301/claude-skills", plugin },
        command: `/plugin marketplace add shreeraj301/claude-skills\n/plugin install ${plugin}@claude-skills`,
        status: tested ? "tested" : "documented", warnings: ["Slash commands: run inside Claude Code, not in a shell.", ...(gh.contents.scripts.state !== "none-observed" ? ["Ships scripts the agent may run. Read them before installing."] : [])], reason: tested ? tested.note : "The repository's marketplace.json lists this plugin; not run in this build.",
        source: { ref: `git:${gh.identity.repository}@${commit.slice(0, 12)}` },
      });
    }

    const agentSupport = agents.map((agent) => ({
      agent, support: (gh.hasHooks && agent !== "claude-code" ? "partial" : "documented") as "partial" | "documented",
      note: gh.hasHooks && agent !== "claude-code" ? "Instructions install; the hook does not run." : null,
    }));

    let related = (d?.related ?? []).filter((r) => {
      const ok = locations[r.id] && approved.entries.find((x) => x.id === r.id && x.pick === "Yes");
      if (!ok) gaps.push({ id: e.id, kind: "related-not-listed", detail: `Related skill ${r.id} is not in the catalogue.`, severity: "low" });
      return ok;
    });

    const verification = !ghFresh ? "unverified" : !gh.identity.licence.spdx || ssState !== "ok" ? "partial" : "verified";
    const freshness: SkillRecord["freshness"] = [
      { provider: "github", state: ghFresh ? "ok" : "stale", retrievedAt: ghFresh ? opt.now : prev?.freshness.find((f) => f.provider === "github")?.retrievedAt ?? null, lastAttempt: opt.now, error: ghFresh ? null : ghError, fields: ["identity", "contents", "usage", "behaviour.description", "activity.latestSkillChange", "activity.firstSkillCommit", "activity.changelog"] },
      { provider: "skills.sh", state: ssState, retrievedAt: ssRetrieved, lastAttempt: opt.now, error: ssFailed ? "refresh failed" : null, fields: ["activity.installs", "activity.repoStars", "activity.firstListed", "trust"] },
    ];

    const rec: Omit<SkillRecord, "recordRevision" | "evidence"> & { evidence?: string[] } = {
      schemaVersion: SCHEMA_VERSION,
      id: e.id,
      slug: e.id,
      aliases: [...new Set([...(e.aliases ?? []), ...(gh.identity.declaredName !== e.id ? [gh.identity.declaredName] : [])])].sort(),
      displayName: e.id,
      contentRevision: gh.contentHash,
      verification,
      freshness,
      identity: gh.identity,
      discovery: {
        summary: e.summary, domain: e.domain, categories: [e.domain], tags: d ? d.triggers.slice(0, 6) : [], agents: agentSupport, related,
        editorialStatus: "listed", editorialNote: e.note,
      },
      activity: { ...activity, latestSkillChange: gh.latest, firstSkillCommit: gh.first, changelog: gh.changelog },
      contents: gh.contents,
      trust,
      usage: gh.usage,
      behaviour: {
        description: gh.description, triggers: d?.triggers ?? [], exclusions: d?.exclusions ?? [], rules,
        rulesState: d ? "summarised" : "not-yet-summarised", examples: d?.examples ?? [], conflicts,
      },
      install: { routes },
    };
    // collect evidence ids referenced anywhere in the record
    const refs = new Set<string>(["editorial:approved", ...(d ? ["editorial:deep"] : []), AGENTS_DOC]);
    JSON.stringify(rec, (k, v) => { if (k === "ref" && typeof v === "string") refs.add(v); return v; });
    rec.evidence = [...refs].sort();
    records.push({ ...(rec as SkillRecord), recordRevision: revisionOf(rec) });
  }

  // a declared name shared by two records is ambiguous: keep it only as editorial aliases say
  const nameCount = new Map<string, number>();
  for (const r of records) for (const a of new Set([r.id, ...r.aliases])) nameCount.set(a, (nameCount.get(a) ?? 0) + 1);
  for (const r of records) {
    const editorial = approved.entries.find((x) => x.id === r.id)?.aliases ?? [];
    const keep = r.aliases.filter((a) => editorial.includes(a) || nameCount.get(a) === 1);
    if (keep.length !== r.aliases.length) log.push(`${r.id}: dropped ambiguous alias ${r.aliases.filter((a) => !keep.includes(a)).join(", ")}`);
    r.aliases = keep;
  }
  // fill in the other side of each conflict anchor
  for (const r of records) for (const c of r.behaviour.conflicts) for (const ev of c.evidence) if (!ev.anchor.commit) ev.anchor.commit = records.find((x) => x.id === ev.id)?.identity.commit ?? "unknown";
  for (const r of records) r.recordRevision = revisionOf({ ...r, recordRevision: undefined });

  records.sort((a, b) => a.id.localeCompare(b.id));
  candidates.sort((a, b) => a.id.localeCompare(b.id));
  // keep only evidence that something points at
  const used = new Set(records.flatMap((r) => r.evidence));
  const ev = [...evidence.values()].filter((x) => used.has(x.id)).sort((a, b) => a.id.localeCompare(b.id));
  const catalog: Catalog = { schemaVersion: SCHEMA_VERSION, snapshotRevision: revisionOf(records.map((r) => [r.id, r.recordRevision])), generatedAt: opt.now, skills: records };
  return { catalog, evidence: ev, candidates, gaps: gaps.sort((a, b) => (a.severity + a.id).localeCompare(b.severity + b.id)), log };
}
