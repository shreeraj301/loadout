# Loadout core v1: handoff for Codex

This package is the data and logic layer behind Loadout. It holds the approved catalogue, the refresh pipeline, skill analysis, install plans and a read-only MCP server. The site (Blind Emboss, Porcelain, Herbarium, Equilibrium) should read everything from here and add no data of its own.

Owner: Shreeraj Narwade. He owns editorial decisions, the private repository `shreeraj301/loadout`, the Vercel connection, Cloudflare and the domain. Leave hosting and DNS to him.

## Start here

```
npm ci
npm run validate
npm run typecheck
npm test
npm run example
npm run mcp:smoke
```

Node 22.20 or newer. All six ran clean on Node 22.23.5 and npm 10.9.9 from a fresh copy of this folder. See `reports/test-results.json`.

## What is in the box

| Path | What it is |
| --- | --- |
| `contracts/index.ts` | The TypeScript interface (zod schemas and types). Stable for v1. Browser-safe. |
| `contracts/catalog.schema.json` | JSON Schema generated from the contracts (`npm run schema:export`). |
| `data/catalog.json` | 191 published records: every skill Shreeraj approved as Yes that still exists at its source. |
| `data/evidence.json` | 802 evidence items. Every `ref` in a record points here: git commits, skills.sh pages, audit reports, docs. |
| `data/candidates.json` | 55 skills not published: 36 Maybes and 19 that vanished upstream. |
| `data/editorial/` | Human input: the approved list, where each skill lives, deep reviews of five skills, and real install tests. |
| `data/sources/skills-sh-2026-12-18.json` | skills.sh installs, stars, first-seen dates and audit results for 182 skills. |
| `src/index.ts` | All operations. Pure functions over a catalogue. Browser-safe. |
| `src/server.ts` | Loads and validates `data/` once; `handle(op, input)` for route handlers. Server only. |
| `src/mcp/server.ts` | Read-only MCP over stdio (`npm run mcp`). Same dispatch as the app. |
| `src/sync/` | The refresh pipeline (git cache, analysis, build). Server only. |
| `examples/` | 25 sample requests, their saved responses, and `integration.ts`, which shows the usage. |
| `tests/` | 15 tests, including acceptance cases 1 to 7. Fixtures build their own tiny git repos; no network. |
| `reports/` | Verification notes, test results, gaps. |

## Using it in the Next.js app

Server (route handler, server component, server action):

```ts
import { handle, getLoadout } from "loadout-core/src/server";
export async function POST(req: Request, { params }: { params: { op: string } }) {
  return Response.json(handle(params.op, await req.json()));
}
```

Browser: import `createLoadout` from `src/index.ts` and pass it a catalogue you fetched. Note that `catalog.json` is 3.2 MB because it lists every file of every skill (taste-skill alone ships 3,531 files). For the library grid, call `listSkills` on the server and send the `SkillListItem` projection instead of the full catalogue.

Every operation returns `{ ok: true, data }` or `{ ok: false, error: { code, message, details? } }`. Error codes: `UNKNOWN_SKILL` (with suggestions), `INVALID_INPUT`, `KIT_TOO_LARGE`, `DUPLICATE_IN_KIT`, `UNSUPPORTED_AGENT`, `UNSUPPORTED_SHELL`, `NO_ROUTE`.

## Operations and which experience uses them

| Operation | Use |
| --- | --- |
| `listSkills` | Blind Emboss labels and sorting. Unknown metrics sort last, never as zero. |
| `getSkill` | Any detail view. Accepts id or alias (`taste`, `design-taste-frontend` and `taste-skill` are one record). |
| `searchRules` | Blind Emboss rule search. Hits link to the exact line at the pinned commit. Only the five reviewed skills have rules so far. |
| `compareSkills` | Duel. 2 to 4 skills side by side. |
| `analyzeTask` | Will it fire? Deterministic word matching against descriptions and editorial triggers. No model, nothing sent anywhere. Labelled as an estimate. |
| `analyzeKit` | Equilibrium. Up to 6 skills: always-loaded total, per-skill and running cost, worst case, unknowns, shared files, conflicts, overlaps. Budget defaults to 12,000 and is configurable per call or with `LOADOUT_BUDGET_TOKENS`. |
| `scanStack` | Stack scan. Parses pasted package.json, pubspec or a file list in process. |
| `buildInstallPlan` | Claude Code, Codex and Cursor; POSIX or PowerShell quoting; project or global. Groups skills from one repository into one command. Shreeraj's skills use his Claude Code plugin route in Claude Code, so a mixed kit gives shell steps plus slash commands. |
| `getExamples` | Herbarium examples, labelled as demonstrations written by a person, with whether the matcher agrees. |
| `getRelated` | Porcelain and Herbarium: editorial relations, same repository, same maker, conflicts. |
| `collectionOrder` | Porcelain: a stable order (domain, then first listed, then id). |

Art keys: use `contentRevision` for anything visual that should change only when the skill's own files change. `recordRevision` changes when anything in the record changes. Neither changes with fetch times.

## Refreshing the data (`npm run sync`)

Run on a server or a scheduled job, never in a browser request.

1. `npm run sync` clones (first run) or fetches each source repository into `LOADOUT_CACHE_DIR` (default `.cache/repos`, about 70 repos, blobless and sparse). `npm run sync:offline` uses the cache as it is.
2. It re-finds every approved skill by pinned path, then by declared name, then by folder name, re-measures it, re-checks every rule anchor, and validates the result.
3. Only a valid result is written. The previous `catalog.json`, `evidence.json` and `candidates.json` are copied to `data/previous/` first.
4. To roll back: `npm run sync:restore` copies `data/previous/` back.

If a provider fails, the last good values stay, marked `stale` in the field and in `record.freshness`, with their original retrieval time. Records keep their IDs. A first clean run from an empty cache took 2 min 19 s here; a second run over the same commits gave the identical snapshot revision.

skills.sh has no open API (its API needs a Vercel OIDC token), so `sync` does not fetch it. It reads the newest `data/sources/skills-sh-YYYY-MM-DD.json`. After 8 days (`LOADOUT_SKILLS_SH_MAX_AGE_DAYS`) those values are marked stale. Adding a fetcher is the main open job; see `reports/gaps.json` and `reports/verification.md`.

## Rules that must hold

- Never run a visitor's pasted command, execute fetched skill code, or send private task or stack text to an outside service. Nothing in this package does.
- Missing values are `null` with a reason. Zero means zero.
- Never add a skill to `data/catalog.json` by hand. Add it to `data/editorial/approved.json` and `locations.json`, then sync.
- Keys, private URLs and credentials stay out of browser responses and sample data. `.env.example` lists names only.

## Editorial files (Shreeraj's)

- `approved.json`: his seed-sheet decisions of 18 Dec 2026 (Yes, Maybe, Cut), his summaries and notes.
- `locations.json`: where each skill was found on 18 Dec 2026.
- `deep.json`: rules (original summaries, each pinned to a line and a text fragment that must still be there), triggers, exclusions, examples, relations and the one known conflict, for the five deep skills.
- `install-tests.json`: the 15 real installs (5 skills x 3 agents) with skills CLI 1.11.0.
