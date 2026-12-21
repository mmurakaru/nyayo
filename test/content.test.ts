import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { build } from "esbuild";
import { build as buildWithVite } from "vite";
import csvVite from "@nyayo/csv/vite";
import graphqlVite from "@nyayo/graphql/vite";
import markdownVite from "@nyayo/markdown/vite";
import pythonVite from "@nyayo/python/vite";
import yamlVite from "@nyayo/yaml/vite";
import csv from "@nyayo/csv/esbuild";
import graphql from "@nyayo/graphql/esbuild";
import markdown from "@nyayo/markdown/esbuild";
import python from "@nyayo/python/esbuild";
import yaml from "@nyayo/yaml/esbuild";
import { examples } from "../tools/code-card/examples.ts";
import { compiler, failure, missing, root, run } from "./support/commands.ts";
import { configureCompiler, temporaryDirectory } from "./support/project.ts";
import type { TestContext } from "node:test";

const names = ["python", "csv", "yaml", "markdown", "graphql"] as const;
const skip = missing("python3");
const schema = "type Query { trace(id: ID!): Trace } type Trace { tokens: Int! }";

function project(context: TestContext) {
  const directory = temporaryDirectory(context, root);

  for (const name of names) {
    const example = examples[name];

    writeFileSync(join(directory, example.file), example.source);
  }

  writeFileSync(join(directory, "schema.graphql"), schema);
  writeFileSync(
    join(directory, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: { strict: true, module: "nodenext", noEmit: true, types: ["node"] },
      contentMappers: names.map((name) => ({ package: "@nyayo/" + name })),
      files: ["main.ts"],
    }),
  );

  return directory;
}

test("the content cards infer their types and reject invalid inputs", { skip }, (context) => {
  const directory = project(context);
  const entry = join(directory, "main.ts");
  const source = names.map((name) => examples[name].usage).join("\n");

  writeFileSync(
    entry,
    source +
      `
    scores satisfies number[];
    labels satisfies string[];
    tools satisfies readonly ["search","read"];
    role satisfies "reviewer";
    tokens satisfies number | undefined;
  `,
  );
  run(directory, "node", compiler, "--runExternalCode");
  writeFileSync(
    entry,
    source +
      `
    top_scores(["wrong"]);
    cases[0].unknownColumn;
    config.agent.maxSteps satisfies 5;
    frontmatter.unknownField;
    client.query(trace, {id: false});
    data?.trace?.missing;
    tokens satisfies string;
  `,
  );

  const errors = failure(directory, "node", compiler, "--runExternalCode");

  for (const message of [
    "number",
    "unknownColumn",
    "5",
    "unknownField",
    "boolean",
    "missing",
    "string",
  ]) {
    assert.ok(errors.includes(message), errors);
  }

  assert.equal(errors.match(/error TS/g)?.length, 7, errors);
});

test("Node, Vite and esbuild load the same five content modules", { skip }, async (context) => {
  const directory = project(context);

  writeFileSync(
    join(directory, "main.mjs"),
    `
    import {execute,buildSchema} from "graphql";
    import trace from "./trace.graphql";
    import {top_scores} from "./retrieval.py";
    import rows from "./evals.csv";
    import config from "./agent.yaml";
    import body, {frontmatter} from "./review.md";
    const result = await execute({
      schema:buildSchema(${JSON.stringify(schema)}),document:trace,
      variableValues:{id:"run-42"},rootValue:{trace:({id})=>({tokens:id.length})}
    });
    console.log(JSON.stringify([result.data,await top_scores([0.71,0.96,0.83],2),rows[1],config.agent.maxSteps,frontmatter.role,body]));
  `,
  );

  const expected = [
    { trace: { tokens: 6 } },
    [0.96, 0.83],
    { prompt: "Summarize this patch", expected: "review" },
    12,
    "reviewer",
    "Find regressions in the proposed patch.",
  ];
  const flags = names.flatMap((name) => ["--import", "@nyayo/" + name + "/register"]);

  assert.deepEqual(JSON.parse(run(directory, "node", ...flags, "main.mjs")), expected);

  await build({
    absWorkingDir: directory,
    entryPoints: ["main.mjs"],
    outfile: "bundle.mjs",
    platform: "node",
    bundle: true,
    format: "esm",
    packages: "external",
    plugins: [csv(), graphql(), markdown(), python(), yaml()],
  });
  assert.deepEqual(JSON.parse(run(directory, "node", "bundle.mjs")), expected);

  await buildWithVite({
    root: directory,
    configFile: false,
    logLevel: "error",
    plugins: [csvVite(), graphqlVite(), markdownVite(), pythonVite(), yamlVite()],
    ssr: { external: ["@nyayo/python", "graphql"] },
    build: { ssr: "main.mjs", outDir: "server" },
  });
  assert.deepEqual(JSON.parse(run(directory, "node", "server/main.js")), expected);
});

for (const [name, file, source, problem] of [
  ["csv", "a.csv", "id,id\n1,2", "unique CSV"],
  ["yaml", "a.yml", "key: 1\nkey: 2", "unique"],
  ["markdown", "a.md", "---\nrole: test", "closing frontmatter"],
  ["graphql", "a.gql", "query Test { missing }", "Cannot query field"],
  ["python", "a.py", "def test(x) -> str: return x", "Expected int"],
] as const) {
  test(
    name + " reports invalid content through TypeScript and Node",
    { skip: name === "python" && skip },
    (context) => {
      const directory = temporaryDirectory(context, root);
      const packageName = "@nyayo/" + name;

      configureCompiler(directory, packageName);
      writeFileSync(join(directory, "schema.graphql"), schema);
      writeFileSync(join(directory, file), source);
      writeFileSync(join(directory, "main.ts"), `import "./${file}";`);

      const diagnostics = failure(directory, "node", compiler, "--runExternalCode");
      const runtime = failure(directory, "node", "--import", packageName + "/register", "main.ts");

      for (const output of [diagnostics, runtime]) {
        assert.ok(output.includes(problem), output);
      }
    },
  );
}

test("data imports preserve quoted fields, reserved keys and Markdown line endings", (context) => {
  const directory = temporaryDirectory(context, root);

  writeFileSync(join(directory, "data.csv"), '\uFEFFid,text,__proto__\r\n001,"a,b\r\nc",safe\r\n');
  writeFileSync(join(directory, "data.yml"), '__proto__: value\nname: "001"');
  writeFileSync(
    join(directory, "prompt.markdown"),
    "---\r\nname: agent\r\n---\r\nfirst\r\n---\r\nsecond",
  );
  writeFileSync(join(directory, "plain.md"), "# Hello\n");
  writeFileSync(
    join(directory, "main.mjs"),
    `
    import rows from "./data.csv";
    import config from "./data.yml";
    import body, {frontmatter} from "./prompt.markdown";
    import plain, {frontmatter as empty} from "./plain.md";
    console.log(JSON.stringify([rows[0].id,rows[0].text,rows[0].__proto__,config.__proto__,config.name,body,frontmatter,plain,empty]));
  `,
  );

  const flags = ["yaml", "markdown", "csv"].flatMap((name) => [
    "--import",
    "@nyayo/" + name + "/register",
  ]);
  const output = run(directory, "node", ...flags, "main.mjs");

  assert.deepEqual(JSON.parse(output), [
    "001",
    "a,b\r\nc",
    "safe",
    "value",
    "001",
    "first\r\n---\r\nsecond",
    { name: "agent" },
    "# Hello\n",
    {},
  ]);
});

test(
  "Python inspection leaves top-level code alone and calls support async defaults",
  { skip },
  (context) => {
    const directory = temporaryDirectory(context, root);

    configureCompiler(directory, "@nyayo/python");
    writeFileSync(
      join(directory, "score.py"),
      `
from pathlib import Path
Path("executed").touch()

async def score(weights: dict[str, float], label: str = "match") -> float | None:
    print("diagnostic")
    return weights.get(label)
`,
    );
    writeFileSync(
      join(directory, "main.ts"),
      `
    import { score } from "./score.py";
    const result: number | null = await score({match:0.75});
  `,
    );
    run(directory, "node", compiler, "--runExternalCode");
    writeFileSync(
      join(directory, "main.mjs"),
      `
    import { score } from "./score.py";
    import { existsSync } from "node:fs";
    console.log(JSON.stringify([existsSync("executed"),await score({match:0.75}),await score({})]));
  `,
    );

    const output = run(directory, "node", "--import", "@nyayo/python/register", "main.mjs");

    assert.deepEqual(JSON.parse(output), [false, 0.75, null]);
  },
);

test("GraphQL supports fragments, aliases and enum variables", (context) => {
  const directory = temporaryDirectory(context, root);

  configureCompiler(directory, "@nyayo/graphql");
  writeFileSync(
    join(directory, "schema.graphql"),
    "enum State { DONE FAILED } type Trace { tokens: Int! } type Query { traces(state: State!): [Trace!]! }",
  );
  writeFileSync(
    join(directory, "traces.gql"),
    `
    fragment Usage on Trace { total: tokens }
    query Traces($state: State!) { traces(state: $state) { ...Usage } }
  `,
  );
  writeFileSync(
    join(directory, "main.ts"),
    `
    import traces from "./traces.gql";
    import type { ResultOf, VariablesOf } from "@nyayo/graphql";
    const variables: VariablesOf<typeof traces> = { state: "DONE" };
    const result: ResultOf<typeof traces> = { traces: [{total:5}] };
    result.traces[0].total satisfies number;
  `,
  );
  run(directory, "node", compiler, "--runExternalCode");
});
