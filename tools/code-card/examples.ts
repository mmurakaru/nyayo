import type { Example } from "./render.types.ts";

const usageQuery = `import postgres from "postgres";
import usage from "./usage.sql";

const sql = postgres();
const run = await usage.run(sql, { runId: 42 });`;

const gatewaySpend = `import { createClient } from "@clickhouse/client";
import spend from "./spend.chsql";

const client = createClient();
const hour = await spend.run(client, { key: "ops" });`;

export const banner = `import { is_over_budget } from "./budget.rs";
${gatewaySpend}
const alert = is_over_budget(hour?.usd ?? 0, 500);`;

export const examples = {
  protobuf: {
    file: "inference.proto",
    language: "proto",
    source: `syntax = "proto3";

message InferenceRequest {
  string model = 1;
  uint32 max_tokens = 2;
}`,
    usage: `import { InferenceRequest } from "./inference.proto";

const input = { model: "reviewer", maxTokens: 4096 };
const bytes = InferenceRequest.encode(input);`,
    hover: "const bytes: Uint8Array",
  },
  python: {
    file: "retrieval.py",
    language: "python",
    source: `def top_scores(scores: list[float], k: int = 3) -> list[float]:
    return sorted(scores, reverse=True)[:k]`,
    usage: `import { top_scores } from "./retrieval.py";

const scores = await top_scores([0.71, 0.96, 0.83], 2);`,
    hover: "const scores: number[]",
  },
  yaml: {
    file: "agent.yaml",
    language: "yaml",
    source: `agent:
  name: reviewer
  tools: [search, read]
  maxSteps: 12`,
    usage: `import config from "./agent.yaml";

const tools = config.agent.tools;`,
    hover: 'const tools: readonly ["search", "read"]',
  },
  markdown: {
    file: "review.md",
    language: "markdown",
    source: `---
role: reviewer
temperature: 0.2
---
Find regressions in the proposed patch.`,
    usage: `import prompt, { frontmatter } from "./review.md";

const request = { prompt, ...frontmatter };
const role = request.role;`,
    hover: 'const role: "reviewer"',
  },
  csv: {
    file: "evals.csv",
    language: "csv",
    source: `prompt,expected
"Find the latest run",search
"Summarize this patch",review`,
    usage: `import cases from "./evals.csv";

const labels = cases.map(row => row.expected);`,
    hover: "const labels: string[]",
  },
  go: {
    file: "context.go",
    language: "go",
    source: `package context

func ShouldCompact(used, limit int) bool {
    return used >= limit*9/10
}`,
    usage: `import { ShouldCompact } from "./context.go";

const compact = ShouldCompact(118_000, 128_000);`,
    hover: "const compact: boolean",
  },
  graphql: {
    file: "trace.graphql",
    language: "graphql",
    source: `query Trace($id: ID!) {
  trace(id: $id) {
    tokens
  }
}`,
    usage: `import { Client, fetchExchange } from "@urql/core";
import trace from "./trace.graphql";

const url = process.env.GRAPHQL_URL!;
const client = new Client({ url, exchanges: [fetchExchange] });
const { data } = await client.query(trace, { id: "run-42" });
const tokens = data?.trace?.tokens;`,
    hover: "const tokens: number | undefined",
  },
  clickhouse: {
    file: "spend.chsql",
    language: "sql",
    source: `SELECT toFloat64(ifNull(sum(charge_usd), 0)) AS usd
FROM inference_calls
WHERE key_id = {key:String}
  AND finished_at >= now() - INTERVAL 1 HOUR`,
    usage: gatewaySpend,
    hover: "const hour: { usd: number } | null",
  },
  sql: {
    file: "usage.sql",
    language: "sql",
    source: `select count(*)::int as steps,
       coalesce(sum(tokens), 0)::int as used
from agent_steps
where run_id = :runId::int`,
    usage: usageQuery,
    hover: `const run: {
  steps: number;
  used: number;
} | null`,
  },
  toml: {
    file: "agent.toml",
    language: "toml",
    source: `[context]
limit = 128000
reserve = 4096
strategy = "summarize"`,
    usage: `import config from "./agent.toml";

const context = config.context;`,
    hover: `const context: {
  readonly limit: 128000;
  readonly reserve: 4096;
  readonly strategy: "summarize";
}`,
  },
  rust: {
    file: "budget.rs",
    language: "rust",
    source: `pub fn is_over_budget(hourly: f64, daily: f64) -> bool {
    hourly * 24.0 > daily
}`,
    usage: `import { is_over_budget } from "./budget.rs";

const alert = is_over_budget(24.50, 500);`,
    hover: "const alert: boolean",
  },
  zig: {
    file: "tool_loop.zig",
    language: "zig",
    source: `pub fn shouldStop(calls: u32, maxCalls: u32) bool {
    return calls >= maxCalls;
}`,
    usage: `import { shouldStop } from "./tool_loop.zig";

const toolCalls = 12;
const exhausted = shouldStop(toolCalls, 12);`,
    hover: "const exhausted: boolean",
  },
  ocaml: {
    file: "cache.ml",
    language: "ocaml",
    source: `let hit_rate hits requests =
  if requests = 0 then 0.0
  else float_of_int hits /. float_of_int requests`,
    usage: `import { hit_rate } from "./cache.ml";

const cacheHitRate = hit_rate(84, 100);`,
    hover: "const cacheHitRate: number",
  },
  lua: {
    file: "policy.lua",
    language: "lua",
    source: `function nextStep(budget, reserve)
  if budget < reserve then return "compact" end
  return "continue"
end`,
    usage: `import { nextStep } from "./policy.lua";

const action = await nextStep(3000, 4096);`,
    hover: "const action: LuaValue",
  },
  rex: {
    file: "notes.lua",
    language: "lua",
    source: `local Notes = rex.block_type{
  name = "demo.notes.list",
  title = "Notes",
}

Notes.methods.add = {
  args = { text = "string" },
  run = function(_, args)
    return { text = args.text }
  end,
}`,
    usage: `import { block } from "@nyayo/rex";
import notes from "./notes.lua";

const pane = { session: "review", block: "notes" };
const notesBlock = block(notes, pane);
const added = await notesBlock.add({ text: "ship 1.1" });`,
    hover: "const added: ScriptValue",
  },
  core: {
    file: "prompt.ts",
    language: "ts",
    source: `import { defineMapper } from "@nyayo/core";

export default defineMapper({
  name: "prompt",
  extensions: [".prompt"],
  transform(source) {
    const prompt = JSON.stringify(source.trim());
    return { code: "export default " + prompt };
  },
});`,
    usage: `import mapper from "./prompt.ts";

const result = mapper.transform("Review this diff.");`,
    hover: "const result: { code: string }",
  },
} satisfies Record<string, Example>;
