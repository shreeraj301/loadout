# Verification, 18 Dec 2026

Snapshot `6e5a21e64a504cdc`, generated 2026-12-18T10:16Z from a clean clone of every source repository.

## What was checked, and how

- **Source.** Every published record was rebuilt from its repository at the current commit: SKILL.md located by pinned path, declared name or folder name, then measured (files, licence, scripts, hooks, shell, network, token counts, git history). 191 of 191 have fresh GitHub data.
- **skills.sh.** Installs, repository stars, first-seen dates and the three audit results (Gen Agent Trust Hub, Socket, Snyk) were read from each skill's skills.sh page in Chrome on 2026-12-18 at 09:54 UTC, because the shell cannot reach skills.sh and its API needs a Vercel OIDC token. 182 skills are listed there; 9 are not (all 9 of Shreeraj's own skills).
- **Installs.** 15 real installs with skills CLI 1.11.0 (5 deep skills x Claude Code, Codex, Cursor), each into an empty project with an empty HOME. All 15 landed in the documented folder with the catalogued file count and a SKILL.md matching the catalogued commit. The Claude Code plugin route for Shreeraj's skills was not run (it needs Claude Code itself) and stays `documented`.
- **Determinism.** A second sync over the same commits gave the same snapshot revision. Fetch times are stored but left out of every revision hash.

## Counts

| | |
| --- | --- |
| Approved on the seed sheet | 251 (204 Yes, 42 Maybe, 5 Cut) |
| Published (Yes and still at source) | 191 (170 verified, 21 partial) |
| Candidates, not published | 55 (36 Maybe, 19 removed upstream; 13 of those 19 were Yes) |
| Cut | 5, absent from every output |
| Source repositories | 69 |
| Evidence items | 802 |

Partial means a field is honestly unknown: 12 records have no recognisable licence and 9 are not on skills.sh.

## The five deep skills

| Skill | Commit | Licence | Always / on trigger (tokens, est.) | skills.sh | Rules |
| --- | --- | --- | --- | --- | --- |
| frontend-design | anthropics/skills c82f95b | Apache-2.0 | 43 / 1,839 | 1.3M installs; 3 pass | 9 |
| taste-skill | leonxlnx/taste-skill bada7b7 | MIT | 59 / 1,056 | 914.3K installs; Gen Agent Trust Hub **fail**, Socket pass, Snyk warn | 8 |
| emil-design-eng | emilkowalski/skills 82d613b | MIT | 81 / 6,210 | 547.2K installs; Snyk warn W012 | 8 |
| gsap-scrolltrigger | greensock/gsap-skills aed9cfd | MIT | 72 / 4,406 | 114.2K installs; 3 pass | 6 |
| squeeze | shreeraj301/claude-skills 53eda5a | CC-BY-NC-4.0 | 48 / 703 | not listed: installs, stars and audits unknown | 7 |

taste-skill is the only catalogued skill that declares a hook (a Stop hook). The skills CLI docs say hooks run only in Claude Code, Cline and Kiro, so Codex and Cursor plans carry a warning. It also ships 3,531 files, including scripts that call the network.

Token counts use the o200k_base tokenizer, not Claude's. They are labelled estimates and are good for comparing skills, not for billing.

## Acceptance cases

| Case | Result |
| --- | --- |
| 1. Both Taste names resolve to one ID | Pass. `taste-skill`, `design-taste-frontend`, `taste` all resolve to `taste-skill`. |
| 2. Pricing page pair, then one removed | Pass. See note below. |
| 3. Task matching | Pass. "fix mobile overflow" ranks squeeze first, "pin the hero on scroll" gsap-scrolltrigger, "tune the easing on this drawer" emil-design-eng. A SQL migration task matches none of the five. "plan my grandmother's birthday dinner" returns no credible match across all 191. |
| 4. Squeeze without metrics | Pass. Installs, stars and first-listed are `null` with state `unlisted` and a reason; no audit checks, no pass counted; verification `partial`. Unknown installs sort last. |
| 5. Kit edge cases | Pass. Empty kit, alias duplicates counted once with a warning, six slots full, a seventh gives `KIT_TOO_LARGE`, a mixed Claude Code kit gives shell steps plus slash commands, a record with no token count is listed as unknown and not added as zero. |
| 6. Refresh twice, one provider fails | Pass, on fixture repositories. Same revisions on the second run; after an upstream edit with skills.sh down, the GitHub update survives and skills.sh fields keep their last values marked `stale` with the original retrieval time; with one repository down, only its records go `stale`/`unverified`. IDs never change. |
| 7. App and MCP agree | Pass. 25 sample requests through the stdio MCP and 5 through an in-memory MCP give byte-identical results to the app dispatch. |

**Case 2 note.** Against "redo my pricing page so it feels premium", frontend-design is rated likely and taste-skill possible, and the known conflict between them is reported. With taste-skill removed, frontend-design still matches and no conflict is reported. The prototype expected the two to clash over "premium". Neither skill's description contains "premium": the match comes from "redo", which the matcher expands to "redesign" and "reshape" (a listed synonym), plus "page". The clash we report is a different, sourced one: both skills prescribe a full end-to-end workflow for the same task (frontend-design line 47, taste-skill line 30). No rule in one directly forbids what the other requires, at these commits.

## Known disagreements and limits

- The matcher disagrees with one of 20 written examples: "make this button press feel better" is expected to fire emil-design-eng, but "button" is not in its description and one strong word is below the credibility bar. Reported by `getExamples`; locked by a test so a new disagreement fails.
- Only the five deep skills have summarised rules, triggers and examples. The other 186 are matched on their published descriptions alone and return no rule hits.
- Audit results do not say which commit was scanned, so `checkedRevision` is null.
- The network flag counts plain links in instructions as "observed" (detail says "may be links only"); emil-design-eng and gsap-scrolltrigger are flagged this way.
- `optionalReferences` is an upper bound (every text file in the skill folder). For taste-skill that is about 203K tokens.

## For Shreeraj to decide

- 24 published skills have at least one failing third-party audit on skills.sh, including taste-skill. They are published because they were approved; their records show the failure.
- 13 approved skills are gone upstream. Possible successors are suggested only where the same maker has an obvious one: critique and polish (folded into impeccable), building-native-ui (expo-native-ui?), upgrading-expo (expo-upgrade?). None are published.
- 12 published skills have no recognisable licence (no file, or a file that is not a standard text).
