// Acceptance case 6 and the build rules, on fixture repositories (no network).
import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { build } from "../src/sync/build.js";
import { validateAll } from "../src/validate.js";
import { FIXTURES, makeCache, editAndCommit } from "./helpers.js";

const root = join(FIXTURES, "root");
const byId = (r: Awaited<ReturnType<typeof build>>, id: string) => r.catalog.skills.find((s) => s.id === id)!;

test("build: fixture catalogue is valid, honest about unknowns, and excludes removed and cut skills", async () => {
  const cache = makeCache();
  const r = await build({ root, cacheDir: cache, offline: true, now: "2026-12-18T10:00:00.000Z" });
  assert.deepEqual(validateAll(r.catalog, r.evidence, r.candidates), []);
  assert.deepEqual(r.catalog.skills.map((s) => s.id), ["alpha", "beta", "gamma"]);
  assert.ok(!r.candidates.some((c) => c.id === "cutme"), "cut skill stays out of candidates");
  const gone = r.candidates.find((c) => c.id === "gone");
  assert.equal(gone?.status, "removed-upstream");
  assert.ok(r.gaps.some((g) => g.id === "gone" && g.kind === "removed-upstream"));

  const gamma = byId(r, "gamma");
  assert.equal(gamma.activity.installs.value, null);
  assert.equal(gamma.activity.installs.state, "unlisted");
  assert.equal(gamma.trust.state, "unlisted");
  assert.equal(gamma.trust.checks.length, 0);
  assert.equal(gamma.identity.licence.spdx, null);
  assert.equal(gamma.contents.scripts.state, "observed");
  assert.equal(gamma.contents.shell.state, "declared");
  assert.equal(gamma.verification, "partial");

  const beta = byId(r, "beta");
  assert.deepEqual(beta.aliases, ["beta-tool"]);
  assert.equal(beta.identity.licence.spdx, "MIT");
  assert.ok((beta.usage.optionalReferences.tokens ?? 0) > 0);

  const alpha = byId(r, "alpha");
  assert.equal(alpha.behaviour.rules[0].anchor.line, 8);
  assert.equal(alpha.activity.installs.value, 1200);
  assert.equal(alpha.trust.checks[0].status, "warn");
});

test("case 6: two refreshes, then one provider fails; good updates survive, stale fields are marked, IDs stay", async () => {
  const cache = makeCache();
  const first = await build({ root, cacheDir: cache, offline: true, now: "2026-12-18T10:00:00.000Z" });
  const second = await build({ root, cacheDir: cache, offline: true, now: "2026-12-18T11:00:00.000Z", previous: { catalog: first.catalog, evidence: first.evidence } });
  // nothing changed upstream: identical revisions even though the run time differs
  assert.equal(second.catalog.snapshotRevision, first.catalog.snapshotRevision);
  assert.deepEqual(second.catalog.skills.map((s) => [s.id, s.recordRevision]), first.catalog.skills.map((s) => [s.id, s.recordRevision]));

  // upstream change to alpha, and skills.sh is down for this refresh
  editAndCommit(cache, "acme_skills", "skills/alpha/SKILL.md", "\nPrefer ease-out for entrances.\n", "2026-12-18T11:30:00Z");
  const third = await build({ root, cacheDir: cache, offline: true, now: "2026-12-18T12:00:00.000Z", fail: { "skills.sh": true }, previous: { catalog: second.catalog, evidence: second.evidence } });
  assert.deepEqual(validateAll(third.catalog, third.evidence, third.candidates), []);
  assert.deepEqual(third.catalog.skills.map((s) => s.id), second.catalog.skills.map((s) => s.id), "IDs stable");

  const a2 = byId(second, "alpha"), a3 = byId(third, "alpha");
  assert.notEqual(a3.contentRevision, a2.contentRevision, "the GitHub update survived");
  assert.notEqual(a3.identity.commit, a2.identity.commit);
  assert.equal(a3.activity.installs.value, 1200, "last good value kept");
  assert.equal(a3.activity.installs.state, "stale");
  assert.equal(a3.trust.state, "stale");
  const ss = a3.freshness.find((f) => f.provider === "skills.sh")!;
  assert.equal(ss.state, "stale");
  assert.equal(ss.retrievedAt, "2026-12-18T09:00:00.000Z", "stale values keep their original retrieval time");
  assert.equal(ss.lastAttempt, "2026-12-18T12:00:00.000Z");
  assert.equal(a3.freshness.find((f) => f.provider === "github")!.state, "ok");
  assert.equal(a3.verification, "partial");

  // unlisted stays unlisted, not stale: there was never a value
  assert.equal(byId(third, "gamma").activity.installs.state, "unlisted");

  // now GitHub fails for one repository while skills.sh is back
  const fourth = await build({ root, cacheDir: cache, offline: true, now: "2026-12-18T13:00:00.000Z", fail: { github: ["acme/skills"] }, previous: { catalog: third.catalog, evidence: third.evidence } });
  assert.deepEqual(validateAll(fourth.catalog, fourth.evidence, fourth.candidates), []);
  const a4 = byId(fourth, "alpha");
  assert.equal(a4.identity.commit, a3.identity.commit, "kept the last good GitHub data");
  assert.equal(a4.freshness.find((f) => f.provider === "github")!.state, "stale");
  assert.equal(a4.verification, "unverified");
  assert.equal(a4.activity.installs.state, "ok", "skills.sh values fresh again");
  assert.equal(byId(fourth, "gamma").freshness.find((f) => f.provider === "github")!.state, "ok", "other repositories unaffected");
});

test("build: a rule whose line moved is re-anchored; one whose text vanished becomes a gap", async () => {
  const cache = makeCache();
  // push the rule down two lines
  const { writeFileSync, readFileSync } = await import("node:fs");
  const p = join(cache, "acme_skills/skills/alpha/SKILL.md");
  writeFileSync(p, readFileSync(p, "utf8").replace("# Alpha\n", "# Alpha\n\nIntro line.\n"));
  const r = await build({ root, cacheDir: cache, offline: true, now: "2026-12-18T10:00:00.000Z" });
  assert.equal(byId(r, "alpha").behaviour.rules[0].anchor.line, 10);
  writeFileSync(p, readFileSync(p, "utf8").replace("under 200ms", "short"));
  const r2 = await build({ root, cacheDir: cache, offline: true, now: "2026-12-18T10:00:00.000Z" });
  assert.equal(byId(r2, "alpha").behaviour.rules.length, 0);
  assert.ok(r2.gaps.some((g) => g.kind === "rule-anchor-lost"));
  assert.ok(validateAll(r2.catalog, r2.evidence, r2.candidates).some((x) => x.includes("summarised but no rules")), "validation refuses to publish it");
});

test("build: an old skills.sh snapshot is marked stale instead of passing as current", async () => {
  const cache = makeCache();
  const r = await build({ root, cacheDir: cache, offline: true, now: "2027-01-20T10:00:00.000Z" });
  const a = byId(r, "alpha");
  assert.equal(a.activity.installs.value, 1200);
  assert.equal(a.activity.installs.state, "stale");
  assert.match(a.activity.installs.reason ?? "", /days old/);
  assert.equal(a.freshness.find((f) => f.provider === "skills.sh")!.state, "stale");
  assert.deepEqual(validateAll(r.catalog, r.evidence, r.candidates), []);
});
