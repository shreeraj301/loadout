import { cpSync, mkdtempSync, readdirSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { execFileSync } from "node:child_process";

export const ROOT = resolve(import.meta.dirname, "..");
export const FIXTURES = join(ROOT, "tests/fixtures");

const env = (date: string) => ({
  ...process.env,
  GIT_AUTHOR_NAME: "Fixture", GIT_AUTHOR_EMAIL: "fixture@example.invalid",
  GIT_COMMITTER_NAME: "Fixture", GIT_COMMITTER_EMAIL: "fixture@example.invalid",
  GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date, GIT_CONFIG_NOSYSTEM: "1", HOME: tmpdir(),
});
export function git(dir: string, args: string[], date = "2026-12-01T10:00:00Z") {
  return execFileSync("git", ["-c", "init.defaultBranch=main", "-c", "commit.gpgsign=false", ...args], { cwd: dir, env: env(date), encoding: "utf8" });
}

/** A git cache with one commit per fixture repo, at fixed dates so revisions are stable. */
export function makeCache(): string {
  const cache = mkdtempSync(join(tmpdir(), "loadout-cache-"));
  for (const name of readdirSync(join(FIXTURES, "repos"))) {
    const dir = join(cache, name);
    cpSync(join(FIXTURES, "repos", name), dir, { recursive: true });
    git(dir, ["init", "-q"]);
    git(dir, ["add", "-A"]);
    git(dir, ["commit", "-q", "-m", "initial"]);
  }
  return cache;
}

export function editAndCommit(cache: string, repo: string, file: string, append: string, date: string) {
  const dir = join(cache, repo);
  writeFileSync(join(dir, file), readFileSync(join(dir, file), "utf8") + append);
  git(dir, ["commit", "-q", "-am", "edit"], date);
}
