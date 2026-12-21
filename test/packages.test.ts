import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { examples } from "../tools/code-card/examples.ts";
import { compiler, failure, missing, root, run } from "./support/commands.ts";
import { configureCompiler, temporaryDirectory } from "./support/project.ts";

test("an isolated project can use the packed workspace packages", (context) => {
  const directory = temporaryDirectory(context);

  run(root, "pnpm", "--filter", "./packages/*", "pack", "--pack-destination", directory);

  const archives = readdirSync(directory).filter((file) => file.endsWith(".tgz"));
  const names = [
    "core",
    "clickhouse",
    "csv",
    "go",
    "graphql",
    "markdown",
    "protobuf",
    "python",
    "yaml",
    "sql",
    "toml",
    "lua",
    "ocaml",
    "rust",
    "zig",
    "rex",
  ];

  assert.equal(archives.length, names.length);
  const dependencies = Object.fromEntries(
    names.map((name) => {
      const file = archives.find((archive) => archive.startsWith(`nyayo-${name}-`));

      assert.ok(file, `Missing ${name} package`);

      return [`@nyayo/${name}`, `file:${file}`];
    }),
  );
  const project = { private: true, type: "module", dependencies };

  writeFileSync(join(directory, "package.json"), JSON.stringify(project));
  writeFileSync(
    join(directory, "pnpm-workspace.yaml"),
    JSON.stringify({ overrides: dependencies }),
  );
  run(directory, "pnpm", "install", "--prefer-offline", "--no-frozen-lockfile", "--ignore-scripts");
  verifyLanguagePackages(directory);
  verifyContentPackages(directory);
  verifyBinaryPackages(directory);
  configureCompiler(directory, "@nyayo/toml");

  const settings = join(directory, "settings.toml");
  const entry = join(directory, "main.ts");
  const preload = ["--import", "@nyayo/toml/register", entry];

  writeFileSync(settings, "[server]\nport = 8080\n");
  writeFileSync(
    entry,
    `
    import settings from "./settings.toml";
    const port: 8080 = settings.server.port;
    console.log(port);
  `,
  );

  run(directory, "node", compiler, "--runExternalCode");
  assert.equal(run(directory, "node", ...preload), "8080");

  writeFileSync(
    entry,
    'import settings from "./settings.toml"; settings.server.port satisfies 80;',
  );
  assert.match(failure(directory, "node", compiler, "--runExternalCode"), /TS1360/);

  writeFileSync(settings, "[server]\nport\n");
  assert.match(
    failure(directory, "node", compiler, "--runExternalCode"),
    /settings\.toml\(2,5\): error toml1: Invalid TOML document/,
  );
  assert.match(failure(directory, "node", ...preload), /settings\.toml:2:5: Invalid TOML document/);

  const destination = process.env["NYAYO_ARCHIVES"];

  if (destination) {
    mkdirSync(destination, { recursive: true });

    for (const archive of archives) {
      copyFileSync(join(directory, archive), join(destination, archive));
    }
  }
});

function verifyLanguagePackages(directory: string): void {
  writeFileSync(join(directory, "example.lua"), "function sum(a, b) return a + b end");
  writeFileSync(join(directory, "example.rs"), "pub fn add(a: i32, b: i32) -> i32 { a + b }");
  writeFileSync(join(directory, "example.zig"), "pub fn double(a: i32) i32 { return a * 2; }");
  writeFileSync(
    join(directory, "functions.mjs"),
    `
    import { sum } from "./example.lua";
    import { add } from "./example.rs";
    import { double } from "./example.zig";
    import { runScript } from "@nyayo/rex";
    console.log(await sum(1, 2));
  `,
  );

  const preloads = ["rex", "rust", "zig", "ocaml"].flatMap((name) => [
    "--import",
    `@nyayo/${name}/register`,
  ]);
  const result = run(directory, "node", ...preloads, "functions.mjs");

  assert.equal(result, "3");
}

function verifyContentPackages(directory: string): void {
  const names = ["csv", "yaml", "markdown", "graphql", "python"] as const;
  const hasPython = !missing("python3");

  for (const name of names) {
    const { file, source } = examples[name];

    writeFileSync(join(directory, file), source);
  }

  writeFileSync(
    join(directory, "schema.graphql"),
    "type Query { trace(id: ID!): Trace } type Trace { tokens: Int! }",
  );
  writeFileSync(
    join(directory, "content.mjs"),
    `
    import cases from "./evals.csv";
    import agent from "./agent.yaml";
    import { frontmatter } from "./review.md";
    import trace from "./trace.graphql";
    const scores = ${hasPython ? 'await (await import("./retrieval.py")).top_scores([0.3, 0.9], 1)' : "null"};
    console.log(JSON.stringify([cases[0].expected,agent.agent.maxSteps,frontmatter.role,trace.kind,scores]));
  `,
  );

  const preloads = names.flatMap((name) => ["--import", `@nyayo/${name}/register`]);
  const output = run(directory, "node", ...preloads, "content.mjs");

  assert.deepEqual(JSON.parse(output), [
    "search",
    12,
    "reviewer",
    "Document",
    hasPython ? [0.9] : null,
  ]);
}

function verifyBinaryPackages(directory: string): void {
  writeFileSync(join(directory, examples.go.file), examples.go.source);
  writeFileSync(join(directory, examples.protobuf.file), examples.protobuf.source);
  writeFileSync(
    join(directory, "wire.mjs"),
    examples.protobuf.usage + "\nconsole.log(InferenceRequest.decode(bytes).maxTokens);",
  );
  assert.equal(run(directory, "node", "--import", "@nyayo/protobuf/register", "wire.mjs"), "4096");

  if (missing("go")) return;

  writeFileSync(join(directory, "compact.mjs"), examples.go.usage + "\nconsole.log(compact);");
  assert.equal(run(directory, "node", "--import", "@nyayo/go/register", "compact.mjs"), "true");
}
