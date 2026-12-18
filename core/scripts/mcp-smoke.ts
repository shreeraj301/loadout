// npm run mcp:smoke
// Starts the MCP server over stdio, lists its tools, and checks that each sample
// request gives exactly what the app interface (dispatch) gives.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { handle, getLoadout } from "../src/server.js";

const root = resolve(import.meta.dirname, "..");
const requests = JSON.parse(readFileSync(join(root, "examples/requests.json"), "utf8")) as { name: string; op: string; input: unknown }[];
const transport = new StdioClientTransport({ command: process.execPath, args: ["--import", "tsx", join(root, "src/mcp/server.ts")], cwd: root, stderr: "inherit" });
const client = new Client({ name: "loadout-smoke", version: "1.0.0" });
await client.connect(transport);

const { tools } = await client.listTools();
const names = tools.map((t) => t.name).sort();
const notReadOnly = tools.filter((t) => t.annotations?.readOnlyHint !== true).map((t) => t.name);
let failures = 0;
console.log(`tools (${names.length}): ${names.join(", ")}`);
if (notReadOnly.length) { failures++; console.log(`FAIL not marked read-only: ${notReadOnly.join(", ")}`); }

for (const r of requests) {
  const res = await client.callTool({ name: r.op, arguments: r.input as Record<string, unknown> });
  const viaMcp = JSON.parse((res.content as { text: string }[])[0].text);
  const viaApp = { snapshotRevision: getLoadout().snapshotRevision, ...handle(r.op, r.input) };
  const same = isDeepStrictEqual(viaMcp, JSON.parse(JSON.stringify(viaApp)));
  if (!same) failures++;
  console.log(`${same ? "ok  " : "FAIL"} ${r.name} (${r.op})${viaMcp.ok ? "" : ` -> ${viaMcp.error.code}`}`);
}
await client.close();
console.log(failures ? `${failures} failure(s)` : `all ${requests.length} requests match the app interface`);
process.exit(failures ? 1 : 0);
