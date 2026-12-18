// Server-only. Reads a skill folder from the repository cache and measures it.
// Never executes anything from the skill.
import { readFileSync, readdirSync, statSync, lstatSync, existsSync } from "node:fs";
import { join, relative, dirname, basename, extname } from "node:path";
import { parse as parseYaml } from "yaml";
import { getEncoding } from "js-tiktoken";
import { createHash } from "node:crypto";

export const TOKENIZER = "o200k_base (js-tiktoken)";
const enc = getEncoding("o200k_base");
export const countTokens = (s: string) => enc.encode(s).length;

export type Frontmatter = { data: Record<string, unknown>; body: string; bodyStartLine: number; raw: string };

export function splitFrontmatter(text: string): Frontmatter {
  const m = /^---\s*\r?\n([\s\S]*?)\r?\n---\s*(\r?\n|$)/.exec(text);
  if (!m) return { data: {}, body: text, bodyStartLine: 1, raw: "" };
  let data: Record<string, unknown> = {};
  try {
    data = (parseYaml(m[1]) as Record<string, unknown>) ?? {};
  } catch {
    data = {};
  }
  const bodyStartLine = m[0].split("\n").length;
  return { data, body: text.slice(m[0].length), bodyStartLine, raw: m[1] };
}

function walk(dir: string, root = dir, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === ".git") continue;
    const p = join(dir, name);
    const s = lstatSync(p);
    if (s.isSymbolicLink()) continue; // skipped, as the skills CLI does
    if (s.isDirectory()) walk(p, root, out);
    else if (s.isFile()) out.push(relative(root, p));
  }
  return out;
}

/** Every SKILL.md in a cached repo, with its declared name. */
export function indexRepo(dir: string): { path: string; name: string | null }[] {
  if (!existsSync(dir)) return [];
  return walk(dir)
    .filter((p) => basename(p) === "SKILL.md")
    .map((p) => {
      const fm = splitFrontmatter(readFileSync(join(dir, p), "utf8"));
      return { path: p, name: typeof fm.data.name === "string" ? fm.data.name.trim() : null };
    });
}

/** Match by declared name first, then by folder name. */
export function locate(index: { path: string; name: string | null }[], skill: string, preferPath?: string) {
  const s = skill.toLowerCase();
  if (preferPath) {
    const hit = index.find((e) => e.path === preferPath);
    if (hit) return { ...hit, matchedBy: "pinned path" as const };
  }
  const byName = index.filter((e) => (e.name ?? "").toLowerCase() === s);
  if (byName.length) return { ...byName.sort((a, b) => a.path.length - b.path.length)[0], matchedBy: "declared name" as const, duplicates: byName.length - 1 };
  const byDir = index.filter((e) => basename(dirname(e.path)).toLowerCase() === s);
  if (byDir.length) return { ...byDir.sort((a, b) => a.path.length - b.path.length)[0], matchedBy: "folder name" as const, duplicates: byDir.length - 1 };
  return null;
}

const TEXT_EXT = new Set([".md", ".mdx", ".txt", ".rst"]);
const SCRIPT_EXT = new Set([".sh", ".bash", ".py", ".js", ".mjs", ".cjs", ".ts", ".rb", ".ps1", ".go"]);
const CONFIG_EXT = new Set([".json", ".yaml", ".yml", ".toml"]);

export type FileKind = "instructions" | "reference" | "script" | "asset" | "config" | "licence" | "other";
function kindOf(p: string): FileKind {
  const b = basename(p).toUpperCase();
  const e = extname(p).toLowerCase();
  if (p === "SKILL.md") return "instructions";
  if (b.startsWith("LICENSE") || b.startsWith("LICENCE") || b === "NOTICE" || b === "OFL.TXT") return "licence";
  if (SCRIPT_EXT.has(e)) return "script";
  if (TEXT_EXT.has(e)) return "reference";
  if (CONFIG_EXT.has(e)) return "config";
  if ([".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".woff", ".woff2", ".ttf", ".otf", ".mp3", ".wav", ".mp4", ".csv", ".html", ".css"].includes(e)) return "asset";
  return "other";
}

export type Anchor = { file: string; line: number };
export type Flag = { state: "declared" | "observed" | "none-observed" | "unknown"; detail: string | null; evidence: Anchor[] };

function findLines(text: string, re: RegExp, file: string, offset = 0, max = 5): Anchor[] {
  const out: Anchor[] = [];
  text.split("\n").forEach((l, i) => {
    if (out.length < max && re.test(l)) out.push({ file, line: i + 1 + offset });
  });
  return out;
}

const SHELL_RE = /(^\s*(\$ )?(npx|npm|node|python3?|bash|sh|curl|wget|pip|uv|bunx?|pnpm|git|playwright)\s)|```(sh|bash|shell|zsh)/;
const NET_SCRIPT_RE = /\b(fetch\(|https?:\/\/[^\s'"`)]+|axios|requests\.(get|post)|urllib|http\.request|curl |wget )/;
const NET_DOC_RE = /\b(curl|wget|fetch|download|WebFetch|api\.[a-z]|https?:\/\/)/i;

export type Analysis = {
  declaredName: string;
  description: string;
  declaredVersion: string | null;
  licenceField: string | null;
  files: { path: string; kind: FileKind; bytes: number; sha256: string }[];
  tokens: { alwaysLoaded: number; onTrigger: number; optionalReferences: number; referenceFiles: string[] };
  scripts: Flag;
  hooks: Flag;
  shell: Flag;
  network: Flag;
  contentHash: string;
  bodyLines: string[];
  frontmatterKeys: string[];
};

export function analyzeSkill(repoRoot: string, skillPath: string): Analysis {
  const folder = join(repoRoot, dirname(skillPath));
  const text = readFileSync(join(repoRoot, skillPath), "utf8");
  const fm = splitFrontmatter(text);
  const name = String(fm.data.name ?? basename(dirname(skillPath)));
  const description = typeof fm.data.description === "string" ? fm.data.description.replace(/\s+/g, " ").trim() : "";
  const meta = (fm.data.metadata ?? {}) as Record<string, unknown>;
  const declaredVersion = (typeof fm.data.version === "string" ? fm.data.version : typeof meta.version === "string" ? meta.version : null) as string | null;

  const rels = walk(folder).sort();
  const files = rels.map((p) => { const buf = readFileSync(join(folder, p)); return { path: p, kind: kindOf(p), bytes: buf.length, sha256: createHash("sha256").update(buf).digest("hex").slice(0, 16) }; });

  // Context cost. alwaysLoaded = what agents keep in context for discovery (name + description).
  const always = countTokens(`name: ${name}\ndescription: ${description}`);
  const onTrigger = countTokens(fm.body);
  const refFiles = files.filter((f) => f.kind === "reference" && f.path !== "SKILL.md");
  let refTokens = 0;
  for (const f of refFiles) refTokens += countTokens(readFileSync(join(folder, f.path), "utf8"));

  const scriptFiles = files.filter((f) => f.kind === "script");
  const scripts: Flag = scriptFiles.length
    ? { state: "observed", detail: `${scriptFiles.length} script file(s): ${scriptFiles.slice(0, 5).map((f) => f.path).join(", ")}${scriptFiles.length > 5 ? ", …" : ""}`, evidence: scriptFiles.slice(0, 5).map((f) => ({ file: f.path, line: 1 })) }
    : { state: "none-observed", detail: null, evidence: [] };

  const hookFiles = files.filter((f) => /(^|\/)hooks(\/|\.json$)/.test(f.path));
  const hooks: Flag = fm.data.hooks
    ? { state: "declared", detail: `Frontmatter declares hooks: ${Object.keys(fm.data.hooks as object).join(", ")}`, evidence: findLines(text, /^hooks:/, "SKILL.md") }
    : hookFiles.length
      ? { state: "observed", detail: `Hook files: ${hookFiles.map((f) => f.path).join(", ")}`, evidence: hookFiles.map((f) => ({ file: f.path, line: 1 })) }
      : { state: "none-observed", detail: null, evidence: [] };

  const shellAnchors = findLines(fm.body, SHELL_RE, "SKILL.md", fm.bodyStartLine - 1);
  const allowed = String(fm.data["allowed-tools"] ?? "");
  const shell: Flag = /Bash/.test(allowed)
    ? { state: "declared", detail: "allowed-tools includes Bash", evidence: findLines(text, /allowed-tools/, "SKILL.md") }
    : shellAnchors.length || scriptFiles.length
      ? { state: "observed", detail: shellAnchors.length ? "Instructions contain shell commands" : "Ships scripts meant to be run", evidence: shellAnchors }
      : { state: "none-observed", detail: null, evidence: [] };

  const netEv: Anchor[] = [];
  for (const f of scriptFiles.slice(0, 40)) {
    const t = readFileSync(join(folder, f.path), "utf8");
    netEv.push(...findLines(t, NET_SCRIPT_RE, f.path, 0, 1));
    if (netEv.length >= 5) break;
  }
  const docNet = findLines(fm.body, NET_DOC_RE, "SKILL.md", fm.bodyStartLine - 1, 3);
  const network: Flag = netEv.length
    ? { state: "observed", detail: "Scripts reference network calls or URLs", evidence: netEv.slice(0, 5) }
    : docNet.length
      ? { state: "observed", detail: "Instructions mention URLs or downloads (may be links only)", evidence: docNet }
      : { state: "none-observed", detail: null, evidence: [] };

  const h = createHash("sha256");
  for (const f of files) h.update(`${f.path}\0${f.sha256}\0`);

  return {
    declaredName: name,
    description,
    declaredVersion,
    licenceField: typeof fm.data.license === "string" ? fm.data.license : null,
    files,
    tokens: { alwaysLoaded: always, onTrigger, optionalReferences: refTokens, referenceFiles: refFiles.map((f) => f.path) },
    scripts,
    hooks,
    shell,
    network,
    contentHash: h.digest("hex").slice(0, 16),
    bodyLines: text.split("\n"),
    frontmatterKeys: Object.keys(fm.data),
  };
}

const SPDX: [RegExp, string][] = [
  [/^\s*(The )?MIT License/m, "MIT"],
  [/Permission is hereby granted, free of charge, to any person obtaining a copy/, "MIT"],
  [/Apache License,?\s+Version 2\.0/, "Apache-2.0"],
  [/Attribution-ShareAlike 4\.0 International/, "CC-BY-SA-4.0"],
  [/Attribution-NonCommercial 4\.0/, "CC-BY-NC-4.0"],
  [/Attribution 4\.0 International/, "CC-BY-4.0"],
  [/BSD 3-Clause|Redistribution and use in source and binary forms/, "BSD-3-Clause"],
  [/Mozilla Public License,? v(ersion)? 2\.0/i, "MPL-2.0"],
  [/GNU GENERAL PUBLIC LICENSE\s+Version 3/, "GPL-3.0"],
  [/This is free and unencumbered software released into the public domain/, "Unlicense"],
];

/** Licence from the skill folder, then the repo root. Never guessed from a README. */
export function detectLicence(repoRoot: string, skillPath: string, field: string | null) {
  const SPDX_ID = /^[A-Za-z0-9.+-]+$/;
  const dirs = [dirname(skillPath), "."];
  for (const d of dirs) {
    const base = join(repoRoot, d);
    if (!existsSync(base)) continue;
    const lic = readdirSync(base).find((n) => /^(LICEN[SC]E)(\.(md|txt))?$/i.test(n));
    if (lic) {
      const t = readFileSync(join(base, lic), "utf8").slice(0, 4000);
      const hit = SPDX.find(([re]) => re.test(t));
      const file = d === "." ? lic : `${d}/${lic}`;
      if (hit) return { spdx: hit[1], file, reason: null };
      if (field && SPDX_ID.test(field)) return { spdx: field, file, reason: "SPDX id from frontmatter; licence file text not recognised" };
      return { spdx: null, file, reason: "Licence file present but not a recognised standard text" };
    }
  }
  if (field && SPDX_ID.test(field)) return { spdx: field, file: null, reason: "Declared in frontmatter only; no licence file found" };
  return { spdx: null, file: null, reason: field ? `Frontmatter says "${field.slice(0, 80)}" but no licence file was found` : "No licence file or declaration found" };
}
