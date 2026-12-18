/**
 * Loadout core contracts, schema version 1.
 * Browser-safe: this file imports nothing from Node.
 * Every field that can be missing is `null` plus a reason. Zero always means zero.
 */
import { z } from "zod";

export const SCHEMA_VERSION = 1 as const;

// ---------- shared pieces ----------

/** Where a value came from. `ref` points into data/evidence.json. */
export const SourceRef = z.object({
  ref: z.string(),
});

export const MetricState = z.enum([
  "ok", // retrieved and current
  "stale", // last good value kept after a failed refresh
  "unlisted", // the provider does not list this skill
  "unavailable", // provider exists but gave no value
  "not-measured", // we have not measured it yet
]);

export const Metric = z.object({
  value: z.number().nullable(),
  unit: z.string(),
  definition: z.string(),
  window: z.string(),
  state: MetricState,
  reason: z.string().nullable(),
  retrievedAt: z.string().nullable(),
  source: SourceRef.nullable(),
});
export type Metric = z.infer<typeof Metric>;

export const DateValue = z.object({
  value: z.string().nullable(), // ISO date (YYYY-MM-DD) or full UTC timestamp, at its real precision
  precision: z.enum(["day", "second"]).nullable(),
  state: MetricState,
  reason: z.string().nullable(),
  source: SourceRef.nullable(),
});

export const Anchor = z.object({
  file: z.string(), // path inside the skill folder
  line: z.number().int().positive(),
  commit: z.string(),
});

export const BehaviourFlag = z.object({
  state: z.enum(["declared", "observed", "none-observed", "unknown"]),
  detail: z.string().nullable(),
  evidence: z.array(Anchor),
});

export const TokenCost = z.object({
  tokens: z.number().int().nonnegative().nullable(),
  estimate: z.literal(true),
  files: z.array(z.string()),
  reason: z.string().nullable(),
});

export const AgentId = z.enum(["claude-code", "codex", "cursor"]);
export type AgentId = z.infer<typeof AgentId>;

export const VerificationStatus = z.enum([
  "verified", // checked against the source at `source.commit`
  "partial", // source checked, some fields unknown
  "unverified",
]);

export const EditorialStatus = z.enum(["listed", "candidate", "removed-upstream", "excluded"]);

// ---------- the record ----------

export const SkillRecord = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
  slug: z.string(),
  aliases: z.array(z.string()),
  displayName: z.string(),
  /** Changes when anything in the record changes. */
  recordRevision: z.string(),
  /** Changes only when the skill's own files change. Use for subtle art changes. */
  contentRevision: z.string(),
  verification: VerificationStatus,
  /** One entry per provider. A failed refresh keeps the last good values and marks them stale here. */
  freshness: z.array(z.object({
    provider: z.enum(["github", "skills.sh"]),
    state: z.enum(["ok", "stale", "unlisted"]),
    retrievedAt: z.string().nullable(), // when the values in this record were fetched
    lastAttempt: z.string().nullable(), // when the latest refresh tried
    error: z.string().nullable(),
    fields: z.array(z.string()), // record sections this provider fills
  })),

  identity: z.object({
    maker: z.object({ name: z.string(), url: z.string().nullable(), kind: z.enum(["company", "individual", "owner"]) }),
    repository: z.string(), // owner/repo
    repositoryUrl: z.string(),
    skillPath: z.string(), // path to SKILL.md inside the repo
    declaredName: z.string(),
    declaredVersion: z.string().nullable(),
    commit: z.string(),
    commitDate: z.string(),
    licence: z.object({ spdx: z.string().nullable(), file: z.string().nullable(), reason: z.string().nullable() }),
    movedFrom: z.string().nullable(),
  }),

  discovery: z.object({
    summary: z.string(), // original sentence, not copied upstream text
    domain: z.string(),
    categories: z.array(z.string()),
    tags: z.array(z.string()),
    agents: z.array(z.object({ agent: AgentId, support: z.enum(["documented", "partial", "unknown"]), note: z.string().nullable() })),
    related: z.array(z.object({ id: z.string(), reason: z.string() })),
    editorialStatus: EditorialStatus,
    editorialNote: z.string().nullable(),
  }),

  activity: z.object({
    installs: Metric,
    repoStars: Metric,
    firstListed: DateValue,
    latestSkillChange: z.object({ date: z.string().nullable(), commit: z.string().nullable(), source: SourceRef.nullable() }),
    firstSkillCommit: z.object({ date: z.string().nullable(), commit: z.string().nullable(), source: SourceRef.nullable() }),
    changelog: z.array(z.object({ date: z.string(), commit: z.string(), summary: z.string(), kind: z.enum(["skill", "repository"]) })),
  }),

  contents: z.object({
    files: z.array(z.object({ path: z.string(), kind: z.enum(["instructions", "reference", "script", "asset", "config", "licence", "other"]), bytes: z.number().int().nonnegative(), sha256: z.string().describe("first 16 hex of the file hash") })),
    fileCount: z.number().int().nonnegative(),
    scripts: BehaviourFlag,
    hooks: BehaviourFlag,
    shell: BehaviourFlag,
    network: BehaviourFlag,
  }),

  trust: z.object({
    state: z.enum(["ok", "unlisted", "stale"]),
    checks: z.array(z.object({
      provider: z.string(),
      status: z.enum(["pass", "warn", "fail"]).nullable(),
      risk: z.string().nullable(),
      scope: z.literal("skill"),
      checkedRevision: z.string().nullable(),
      date: z.string().nullable(),
      issueCodes: z.array(z.string()),
      reportUrl: z.string(),
      source: SourceRef,
    })),
    note: z.string().nullable(),
  }),

  usage: z.object({
    alwaysLoaded: TokenCost, // name + description from frontmatter
    onTrigger: TokenCost, // SKILL.md body, loaded when the skill fires
    optionalReferences: TokenCost, // other text files the skill may read
    method: z.string(),
    tokenizer: z.string(),
    uncertainty: z.string(),
  }),

  behaviour: z.object({
    description: z.string(), // the skill's own trigger description, plain text, as published
    triggers: z.array(z.string()),
    exclusions: z.array(z.string()),
    rules: z.array(z.object({ id: z.string(), summary: z.string(), anchor: Anchor })),
    rulesState: z.enum(["summarised", "not-yet-summarised"]),
    /** Editorial expectations written by a person, not measured runs. */
    examples: z.array(z.object({ task: z.string(), expect: z.enum(["fire", "not-fire", "maybe"]), why: z.string() })),
    conflicts: z.array(z.object({
      with: z.string(),
      kind: z.enum(["competing-workflow", "contradiction"]),
      summary: z.string(),
      evidence: z.array(z.object({ id: z.string(), anchor: Anchor })),
    })),
  }),

  install: z.object({
    routes: z.array(z.object({
      agent: AgentId,
      method: z.enum(["skills-cli", "claude-plugin", "manual"]),
      prerequisites: z.array(z.string()),
      identifier: z.string(),
      args: z.record(z.string(), z.union([z.string(), z.boolean()])),
      command: z.string().nullable(),
      status: z.enum(["tested", "documented", "syntax-checked", "unsupported"]),
      warnings: z.array(z.string()),
      reason: z.string().nullable(),
      source: SourceRef,
    })),
  }),

  evidence: z.array(z.string()), // all evidence ids used by this record
});
export type SkillRecord = z.infer<typeof SkillRecord>;

/** Light projection for library pages. */
export const SkillListItem = z.object({
  id: z.string(),
  slug: z.string(),
  displayName: z.string(),
  maker: z.string(),
  makerKind: z.enum(["company", "individual", "owner"]),
  summary: z.string(),
  domain: z.string(),
  tags: z.array(z.string()),
  installs: z.number().nullable(),
  installsState: MetricState,
  repoStars: z.number().nullable(),
  firstListed: z.string().nullable(),
  latestSkillChange: z.string().nullable(),
  alwaysLoadedTokens: z.number().nullable(),
  onTriggerTokens: z.number().nullable(),
  trustSummary: z.object({ pass: z.number(), warn: z.number(), fail: z.number(), state: z.enum(["ok", "unlisted", "stale"]) }),
  contentRevision: z.string(),
  verification: VerificationStatus,
});
export type SkillListItem = z.infer<typeof SkillListItem>;

export const Evidence = z.object({
  id: z.string(),
  kind: z.enum(["git", "skills.sh-page", "skills.sh-audit", "documentation", "editorial"]),
  url: z.string(),
  retrievedAt: z.string(),
  commit: z.string().nullable(),
  note: z.string().nullable(),
});
export type Evidence = z.infer<typeof Evidence>;

/** A skill that is not in the public catalogue: a Maybe, or one that vanished upstream. */
export const Candidate = z.object({
  id: z.string(),
  listedAs: z.string(), // owner/repo/skill as it was listed when approved
  pick: z.enum(["Yes", "Maybe"]),
  status: z.enum(["candidate", "removed-upstream"]),
  reason: z.string(),
  domain: z.string(),
  maker: z.string(),
  summary: z.string(),
  repository: z.string().nullable(),
  skillPath: z.string().nullable(),
  commit: z.string().nullable(),
  possibleSuccessor: z.object({ id: z.string(), repository: z.string(), reason: z.string() }).nullable(),
  checkedAt: z.string(),
});
export type Candidate = z.infer<typeof Candidate>;

export const Catalog = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  snapshotRevision: z.string(),
  generatedAt: z.string(),
  skills: z.array(SkillRecord),
});
export type Catalog = z.infer<typeof Catalog>;

// ---------- operations ----------

export const ErrorCode = z.enum([
  "UNKNOWN_SKILL",
  "INVALID_INPUT",
  "KIT_TOO_LARGE",
  "DUPLICATE_IN_KIT",
  "UNSUPPORTED_AGENT",
  "UNSUPPORTED_SHELL",
  "NO_ROUTE",
]);
export type ErrorCode = z.infer<typeof ErrorCode>;
export type Result<T> = { ok: true; data: T } | { ok: false; error: { code: ErrorCode; message: string; details?: unknown } };

export const ListSkillsInput = z.object({
  query: z.string().max(200).optional(),
  domain: z.string().max(80).optional(),
  maker: z.string().max(120).optional(),
  agent: AgentId.optional(),
  trust: z.enum(["any", "no-fail", "all-pass"]).optional(),
  sort: z.enum(["installs", "stars", "recent-change", "name", "always-loaded-tokens"]).optional(),
  page: z.number().int().min(1).optional(),
  pageSize: z.number().int().min(1).max(100).optional(),
});
export type ListSkillsInput = z.infer<typeof ListSkillsInput>;

export const KitInput = z.object({
  ids: z.array(z.string().max(120)).max(50), // dedupe happens after parsing; more than 6 unique is KIT_TOO_LARGE
  budgetTokens: z.number().int().positive().optional(), // example default 12000, configurable
});

export const AnalyzeTaskInput = z.object({
  task: z.string().min(1).max(2000),
  kit: z.array(z.string().max(120)).max(50).optional(),
  limit: z.number().int().min(1).max(20).optional(),
});

export const InstallPlanInput = z.object({
  ids: z.array(z.string().max(120)).min(1).max(50),
  agent: AgentId,
  shell: z.enum(["posix", "powershell"]).optional(),
  scope: z.enum(["project", "global"]).optional(),
});

export const MAX_KIT = 6;
export const DEFAULT_BUDGET_TOKENS = 12000;
