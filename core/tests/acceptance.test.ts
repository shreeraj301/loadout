// Acceptance cases 1 to 5 and 7 on the real snapshot in data/.
import { test } from "node:test";
import assert from "node:assert/strict";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { getLoadout, handle } from "../src/server.js";
import { createServer } from "../src/mcp/server.js";

const l = getLoadout();
const data = <T>(r: { ok: boolean; data?: unknown; error?: unknown }): T => { assert.ok(r.ok, JSON.stringify(r)); return r.data as T; };
type Task = { matches: { id: string; verdict: string; excludedBy: string | null }[]; noCredibleMatch: boolean; coActivation: { ids: string[]; conflicts: { ids: string[] }[] } | null };
type Kit = { ids: string[]; alwaysLoaded: { tokens: number; complete: boolean; unknownIds: string[] }; worstCaseTokens: { tokens: number; complete: boolean; overBudget: boolean }; warnings: string[]; slots: { used: number; free: number }; conflicts: unknown[] };

test("case 1: both Taste names resolve to one ID", () => {
  for (const n of ["taste-skill", "design-taste-frontend", "taste", "TASTE"]) assert.equal(l.resolveId(n), "taste-skill");
  const s = data<{ skill: { id: string; identity: { repository: string; declaredName: string } } }>(l.getSkill("design-taste-frontend"));
  assert.equal(s.skill.id, "taste-skill");
  assert.equal(s.skill.identity.repository, "leonxlnx/taste-skill");
  assert.equal(s.skill.identity.declaredName, "design-taste-frontend");
});

test("case 2: frontend-design + taste-skill on a premium pricing redo, then one removed", () => {
  const task = "redo my pricing page so it feels premium";
  const both = data<Task>(l.analyzeTask({ task, kit: ["frontend-design", "taste-skill"] }));
  assert.deepEqual(both.matches.map((m) => m.id).sort(), ["frontend-design", "taste-skill"]);
  assert.ok(both.coActivation);
  assert.equal(both.coActivation!.conflicts.length, 1, "the competing-workflow conflict is reported");
  const one = data<Task>(l.analyzeTask({ task, kit: ["frontend-design"] }));
  assert.deepEqual(one.matches.map((m) => m.id), ["frontend-design"]);
  assert.equal(one.coActivation, null, "nothing to clash with");
  const kit = data<Kit>(l.analyzeKit({ ids: ["frontend-design", "taste-skill"] }));
  assert.equal(kit.conflicts.length, 1);
  const kit1 = data<Kit>(l.analyzeKit({ ids: ["frontend-design"] }));
  assert.ok(kit1.alwaysLoaded.tokens < kit.alwaysLoaded.tokens);
  // "premium" is in neither description: the match comes from redo -> redesign/reshape and "page"
  const terms = both.matches.flatMap((m) => (m as unknown as { matched: { term: string }[] }).matched.map((x) => x.term));
  assert.ok(!terms.includes("premium"));
});

test("case 3: the right skill for each task, nothing for an unrelated one, and an honest no-match", () => {
  const top = (task: string) => data<Task>(l.analyzeTask({ task })).matches[0]?.id;
  assert.equal(top("fix mobile overflow"), "squeeze");
  assert.equal(top("pin the hero on scroll"), "gsap-scrolltrigger");
  assert.equal(top("tune the easing on this drawer"), "emil-design-eng");
  const five = ["frontend-design", "taste-skill", "emil-design-eng", "gsap-scrolltrigger", "squeeze"];
  const unrelated = data<Task>(l.analyzeTask({ task: "write a SQL migration for the orders table", kit: five }));
  assert.equal(unrelated.matches.length, 0);
  assert.equal(unrelated.noCredibleMatch, true);
  const none = data<Task>(l.analyzeTask({ task: "plan my grandmother's birthday dinner" }));
  assert.equal(none.noCredibleMatch, true);
  assert.equal(none.matches.length, 0);
  // exclusions written by the skill itself are honoured
  const wcag = data<Task & { excluded: { id: string }[] }>(l.analyzeTask({ task: "audit this page for WCAG", kit: ["squeeze"] }));
  assert.equal(wcag.matches.length, 0);
});

test("case 4: squeeze with unavailable metrics shows no zeros and no passing audits", () => {
  const s = data<{ skill: import("../contracts/index.js").SkillRecord }>(l.getSkill("squeeze")).skill;
  assert.equal(s.activity.installs.value, null);
  assert.equal(s.activity.installs.state, "unlisted");
  assert.ok(s.activity.installs.reason);
  assert.equal(s.activity.repoStars.value, null);
  assert.equal(s.activity.firstListed.value, null);
  assert.equal(s.trust.state, "unlisted");
  assert.equal(s.trust.checks.length, 0);
  assert.notEqual(s.verification, "verified");
  const item = data<{ items: { id: string; installs: number | null; trustSummary: { pass: number } }[] }>(l.listSkills({ query: "squeeze" })).items.find((x) => x.id === "squeeze")!;
  assert.equal(item.installs, null);
  assert.equal(item.trustSummary.pass, 0);
  // unknown installs sort last, not as zero
  const all = data<{ items: { installs: number | null }[] }>(l.listSkills({ sort: "installs", pageSize: 100, page: 2 })).items;
  const firstNull = all.findIndex((x) => x.installs === null);
  assert.ok(firstNull === -1 || all.slice(firstNull).every((x) => x.installs === null));
});

test("case 5: empty kit, duplicates, six slots, a seventh, mixed installers, missing token count", () => {
  const empty = data<Kit>(l.analyzeKit({ ids: [] }));
  assert.equal(empty.alwaysLoaded.tokens, 0);
  assert.equal(empty.slots.used, 0);
  assert.ok(empty.warnings.some((w) => w.includes("empty")));

  const dup = data<Kit>(l.analyzeKit({ ids: ["taste-skill", "taste", "design-taste-frontend", "squeeze"] }));
  assert.deepEqual(dup.ids, ["taste-skill", "squeeze"]);
  assert.equal(dup.warnings.filter((w) => w.includes("same skill")).length, 2);

  const six = ["frontend-design", "taste-skill", "emil-design-eng", "gsap-scrolltrigger", "squeeze", "gsap-core"];
  const full = data<Kit>(l.analyzeKit({ ids: six }));
  assert.equal(full.slots.used, 6);
  assert.equal(full.slots.free, 0);
  const seventh = l.analyzeKit({ ids: [...six, "gsap-react"] });
  assert.equal(seventh.ok, false);
  assert.equal(!seventh.ok && seventh.error.code, "KIT_TOO_LARGE");
  const budget = data<Kit>(l.analyzeKit({ ids: six, budgetTokens: 1000 }));
  assert.equal(budget.worstCaseTokens.overBudget, true);

  const plan = data<{ steps: { kind: string; command?: string; commands?: string[]; ids: string[] }[]; warnings: string[] }>(l.buildInstallPlan({ ids: ["frontend-design", "squeeze", "taste-skill"], agent: "claude-code" }));
  assert.deepEqual(plan.steps.map((s) => s.kind).sort(), ["claude-code-slash", "shell", "shell"]);
  assert.ok(plan.warnings.some((w) => w.startsWith("Mixed installers")));
  const codex = data<typeof plan>(l.buildInstallPlan({ ids: ["squeeze", "taste-skill"], agent: "codex", shell: "powershell" }));
  assert.ok(codex.steps.every((s) => s.kind === "shell"), "no Claude Code plugin route outside Claude Code");
  assert.ok(codex.warnings.some((w) => w.includes("hook")));
  const bad = l.buildInstallPlan({ ids: ["squeeze"], agent: "windsurf" as never });
  assert.equal(!bad.ok && bad.error.code, "UNSUPPORTED_AGENT");
  const badShell = l.buildInstallPlan({ ids: ["squeeze"], agent: "codex", shell: "fish" as never });
  assert.equal(!badShell.ok && badShell.error.code, "UNSUPPORTED_SHELL");
});

test("install plans quote names for each shell and group skills from one repository", async () => {
  const { createLoadout } = await import("../src/index.js");
  const { loadSnapshot } = await import("../src/server.js");
  const copy = JSON.parse(JSON.stringify(loadSnapshot().catalog));
  for (const r of copy.skills.find((s: { id: string }) => s.id === "gsap-core").install.routes) r.args.skill = "it's core";
  const l2 = createLoadout(copy);
  const posix = data<{ steps: { command: string; ids: string[] }[] }>(l2.buildInstallPlan({ ids: ["gsap-core", "gsap-scrolltrigger"], agent: "cursor" }));
  assert.equal(posix.steps.length, 1, "one command per repository");
  assert.equal(posix.steps[0].command, "npx skills add greensock/gsap-skills --skill 'it'\\''s core' --skill gsap-scrolltrigger -a cursor");
  const ps = data<typeof posix>(l2.buildInstallPlan({ ids: ["gsap-core"], agent: "cursor", shell: "powershell", scope: "global" }));
  assert.equal(ps.steps[0].command, "npx skills add greensock/gsap-skills --skill 'it''s core' -a cursor -g");
});

test("scanStack reads a package.json locally and suggests matching skills", () => {
  const r = data<{ detected: { tech: string }[]; suggestions: { id: string }[]; privacy: string }>(l.scanStack({ text: JSON.stringify({ dependencies: { gsap: "3", next: "16", react: "19" } }) }));
  assert.deepEqual(r.detected.map((d) => d.tech).sort(), ["GSAP", "Next.js", "React"]);
  assert.ok(r.suggestions.some((s) => s.id.startsWith("gsap-")));
  const txt = data<{ detected: { tech: string }[] }>(l.scanStack({ text: "flutter:\n  sdk: flutter\n" }));
  assert.deepEqual(txt.detected.map((d) => d.tech), ["Flutter"]);
  assert.equal(l.scanStack({ text: "" }).ok, false);
});

test("searchRules links each hit to the exact line at the pinned commit", () => {
  const r = data<{ hits: { id: string; url: string; anchor: { line: number; commit: string } }[] }>(l.searchRules({ query: "ease-in" }));
  const hit = r.hits.find((h) => h.id === "emil-design-eng")!;
  assert.match(hit.url, new RegExp(`/blob/${hit.anchor.commit}/skills/emil-design-eng/SKILL\\.md#L${hit.anchor.line}$`));
});

test("getExamples labels examples as demonstrations and reports where the matcher disagrees", () => {
  const disagree: string[] = [];
  let total = 0;
  for (const id of ["frontend-design", "taste-skill", "emil-design-eng", "gsap-scrolltrigger", "squeeze"]) {
    const r = data<{ kind: string; label: string; examples: { task: string; expect: string; matcher: { predicted: string; agrees: boolean } }[] }>(l.getExamples(id));
    assert.equal(r.kind, "demonstration");
    assert.match(r.label, /Not a recorded agent run/);
    for (const e of r.examples) { total++; if (!e.matcher.agrees) disagree.push(`${id}: "${e.task}" expected ${e.expect}, matcher says ${e.matcher.predicted}`); }
  }
  // Known and reported in reports/verification.md. A new disagreement fails this test.
  assert.deepEqual(disagree, ['emil-design-eng: "make this button press feel better" expected fire, matcher says not-fire'], `${total} examples`);
});

test("case 5b: a record with no token measurement keeps totals honest", async () => {
  const { createLoadout } = await import("../src/index.js");
  const { loadSnapshot } = await import("../src/server.js");
  const copy = JSON.parse(JSON.stringify(loadSnapshot().catalog));
  const g = copy.skills.find((s: { id: string }) => s.id === "gsap-core");
  g.usage.alwaysLoaded = { tokens: null, estimate: true, files: [], reason: "Not measured (test)." };
  const l2 = createLoadout(copy);
  const k = data<Kit>(l2.analyzeKit({ ids: ["gsap-core", "squeeze"] }));
  assert.equal(k.alwaysLoaded.complete, false);
  assert.deepEqual(k.alwaysLoaded.unknownIds, ["gsap-core"]);
  const squeezeOnly = data<Kit>(l2.analyzeKit({ ids: ["squeeze"] }));
  assert.equal(k.alwaysLoaded.tokens, squeezeOnly.alwaysLoaded.tokens, "unknown is not counted as zero or guessed");
  assert.ok(k.warnings.some((w) => w.includes("No token measurement for gsap-core")));
});

test("case 7: the app interface and the MCP give the same IDs, costs, warnings and evidence", async () => {
  const server = createServer();
  const [a, b] = InMemoryTransport.createLinkedPair();
  await server.connect(a);
  const client = new Client({ name: "t", version: "1" });
  await client.connect(b);
  const cases = [
    { op: "analyzeTask", input: { task: "redo my pricing page so it feels premium", kit: ["frontend-design", "taste"] } },
    { op: "analyzeKit", input: { ids: ["frontend-design", "taste-skill", "squeeze"] } },
    { op: "buildInstallPlan", input: { ids: ["frontend-design", "squeeze"], agent: "claude-code" } },
    { op: "getSkill", input: { id: "squeeze" } },
    { op: "analyzeKit", input: { ids: ["a", "b"] } },
  ];
  for (const c of cases) {
    const res = await client.callTool({ name: c.op, arguments: c.input });
    const viaMcp = JSON.parse((res.content as { text: string }[])[0].text);
    const viaApp = JSON.parse(JSON.stringify({ snapshotRevision: l.snapshotRevision, ...handle(c.op, c.input) }));
    assert.deepEqual(viaMcp, viaApp, c.op);
  }
  const ev = await client.callTool({ name: "getEvidence", arguments: { ids: ["doc:skills-cli"] } });
  assert.equal(JSON.parse((ev.content as { text: string }[])[0].text).data[0].id, "doc:skills-cli");
  const { tools } = await client.listTools();
  assert.ok(tools.every((t) => t.annotations?.readOnlyHint === true));
  await client.close();
});
