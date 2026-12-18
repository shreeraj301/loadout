// Read-only MCP server over stdio. Every tool calls the same dispatch as the app,
// so the same input gives the same IDs, costs, warnings and evidence.
// Nothing here writes files, runs commands or reaches the network.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { getLoadout, getEvidence } from "../server.js";
import { dispatch, AgentId, MAX_KIT } from "../index.js";

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;

export function createServer() {
  const loadout = getLoadout();
  const server = new McpServer({ name: "loadout", version: "1.0.0" }, { capabilities: { tools: {} } });

  const reply = (op: string, input: unknown) => {
    const r = dispatch(loadout, op, input);
    const body = { snapshotRevision: loadout.snapshotRevision, ...r };
    return { content: [{ type: "text" as const, text: JSON.stringify(body, null, 1) }], structuredContent: body as Record<string, unknown>, isError: !r.ok };
  };
  const tool = (name: string, title: string, description: string, shape: z.ZodRawShape) =>
    server.registerTool(name, { title, description, inputSchema: shape, annotations: { title, ...READ_ONLY } }, async (args: unknown) => reply(name, args));

  tool("listSkills", "List skills", "Browse the curated catalogue. Filter by query, domain, maker, agent or audit results; sort by installs, stars, recent change, name or always-loaded tokens. Unknown metrics sort last.", {
    query: z.string().max(200).optional(), domain: z.string().max(80).optional(), maker: z.string().max(120).optional(), agent: AgentId.optional(),
    trust: z.enum(["any", "no-fail", "all-pass"]).optional(),
    sort: z.enum(["installs", "stars", "recent-change", "name", "always-loaded-tokens"]).optional(),
    page: z.number().int().min(1).optional(), pageSize: z.number().int().min(1).max(100).optional(),
  });
  tool("getSkill", "Get a skill", "Full record for one skill by id or alias: source commit, licence, files, token costs, audits, rules with line anchors, install routes and evidence ids.", { id: z.string().max(120) });
  tool("searchRules", "Search rules", "Search the summarised rules of reviewed skills. Each hit links to the exact line at the pinned commit.", { query: z.string().min(1).max(200), ids: z.array(z.string().max(120)).max(50).optional(), limit: z.number().int().min(1).max(50).optional() });
  tool("compareSkills", "Compare skills", "Side by side for 2 to 4 skills: installs, stars, token costs, audits, scripts, hooks, network, agents, shared triggers and known conflicts.", { ids: z.array(z.string().max(120)).min(2).max(4) });
  tool("analyzeTask", "Will it fire?", "Estimate which skills an agent would load for a task, from the skills' own descriptions and editorial triggers. Deterministic and local: no model call, the task text is not sent anywhere.", { task: z.string().min(1).max(2000), kit: z.array(z.string().max(120)).max(50).optional(), limit: z.number().int().min(1).max(20).optional() });
  tool("analyzeKit", "Analyze a kit", `Token cost of up to ${MAX_KIT} skills loaded together: always-loaded total, cost per skill, worst case if all fire, unknown counts, shared files, conflicts and overlaps. Budget defaults to 12000 tokens.`, { ids: z.array(z.string().max(120)).max(50), budgetTokens: z.number().int().positive().optional() });
  tool("scanStack", "Scan a stack", "Find skills for a project from a pasted package.json, pubspec.yaml, requirements.txt or file list. Parsed locally; nothing is stored or sent.", { text: z.string().min(1).max(200_000), filename: z.string().max(200).optional() });
  tool("buildInstallPlan", "Install plan", "Commands to install a kit for Claude Code, Codex or Cursor, quoted for a POSIX shell or PowerShell. Loadout never runs them.", { ids: z.array(z.string().max(120)).min(1).max(50), agent: z.string().max(40), shell: z.string().max(40).optional(), scope: z.enum(["project", "global"]).optional() });
  tool("getExamples", "Examples", "Demonstration tasks for a skill, written by a person, with whether the matcher agrees. Not recorded runs.", { id: z.string().max(120) });
  tool("getRelated", "Related skills", "Editorial relations, same repository, same maker and known conflicts for one skill.", { id: z.string().max(120) });

  server.registerTool("getEvidence", { title: "Evidence", description: "Look up evidence entries (source URLs, commits, retrieval times) by id.", inputSchema: { ids: z.array(z.string()).min(1).max(100) }, annotations: { title: "Evidence", ...READ_ONLY } }, async ({ ids }) => {
    const body = { snapshotRevision: loadout.snapshotRevision, ok: true, data: getEvidence(ids) };
    return { content: [{ type: "text" as const, text: JSON.stringify(body, null, 1) }], structuredContent: body };
  });
  return server;
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("src/mcp/server.ts")) {
  const server = createServer();
  await server.connect(new StdioServerTransport());
}
