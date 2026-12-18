// Server-only. Thin wrapper over the git CLI for the repository cache.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { existsSync } from "node:fs";
import { join } from "node:path";

const run = promisify(execFile);

export async function git(cwd: string, args: string[], tries = 1): Promise<string> {
  let last: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      const { stdout } = await run("git", args, { cwd, maxBuffer: 64 * 1024 * 1024, env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } });
      return stdout;
    } catch (e) {
      last = e;
      if (i < tries - 1) await new Promise((r) => setTimeout(r, 1000 * 2 ** i)); // 1s, 2s between network retries
    }
  }
  throw last;
}

export function repoDir(cacheDir: string, repo: string): string {
  return join(cacheDir, repo.replace("/", "_"));
}

/** Clone once (blobless, so history is cheap), then fetch on later runs. */
export async function ensureRepo(cacheDir: string, repo: string, offline: boolean): Promise<{ dir: string; fetched: boolean; error: string | null }> {
  const dir = repoDir(cacheDir, repo);
  try {
    if (!existsSync(join(dir, ".git"))) {
      if (offline) return { dir, fetched: false, error: "not in cache and offline" };
      await git(cacheDir, ["clone", "-q", "--filter=blob:none", "--no-checkout", `https://github.com/${repo}.git`, dir], 3);
      await git(dir, ["sparse-checkout", "set", "--no-cone", "**/SKILL.md", "SKILL.md", "LICENSE*", "**/LICENSE*", "**/plugin.json", "**/marketplace.json"]);
      await git(dir, ["checkout", "-q"]);
      return { dir, fetched: true, error: null };
    }
    if (offline) return { dir, fetched: false, error: null };
    await git(dir, ["fetch", "-q", "origin"], 3);
    await git(dir, ["reset", "-q", "--hard", "origin/HEAD"]);
    return { dir, fetched: true, error: null };
  } catch (e) {
    return { dir, fetched: false, error: String((e as Error).message ?? e).slice(0, 300) };
  }
}

/** Make the given folders present on disk (sparse checkout keeps the rest out). */
export async function materialise(dir: string, folders: string[]): Promise<void> {
  let current: string[];
  try {
    current = (await git(dir, ["sparse-checkout", "list"])).split("\n").filter(Boolean);
  } catch {
    return; // not a sparse checkout: everything is already on disk
  }
  const want = new Set(current);
  for (const f of folders) want.add(f === "." ? "*" : `${f}/**`);
  if (want.size === current.length) return;
  await git(dir, ["sparse-checkout", "set", "--no-cone", ...want]);
  await git(dir, ["checkout", "-q"]);
}

export async function head(dir: string): Promise<{ commit: string; date: string }> {
  const out = (await git(dir, ["log", "-1", "--format=%H %cI"])).trim();
  const [commit, date] = out.split(" ");
  return { commit, date: new Date(date).toISOString() };
}

export type Commit = { commit: string; date: string; subject: string };

/** Commits that touched a path, newest first. Renames are not followed. */
export async function pathLog(dir: string, path: string, limit = 12): Promise<Commit[]> {
  const out = await git(dir, ["log", `-${limit}`, "--format=%H%x1f%cI%x1f%s", "--", path]);
  return out.split("\n").filter(Boolean).map((l) => {
    const [commit, date, subject] = l.split("\x1f");
    return { commit, date: new Date(date).toISOString(), subject };
  });
}

export async function firstCommit(dir: string, path: string): Promise<Commit | null> {
  const out = await git(dir, ["log", "--reverse", "--format=%H%x1f%cI%x1f%s", "--", path]);
  const l = out.split("\n").find(Boolean);
  if (!l) return null;
  const [commit, date, subject] = l.split("\x1f");
  return { commit, date: new Date(date).toISOString(), subject };
}
