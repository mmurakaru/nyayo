import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { build } from "esbuild";
import sql from "@nyayo/sql/esbuild";
import { examples } from "../tools/code-card/examples.ts";
import { compiler, failure, missing, root, run } from "./support/commands.ts";
import { configureCompiler, temporaryDirectory } from "./support/project.ts";

const tokens = "pub fn remaining(limit: u32, used: u32) -> u32 { limit.saturating_sub(used) }";
const program = `import { remaining } from "./tokens.rs";
${examples.sql.usage}
const budget = remaining(128_000, run?.used ?? 0);`;

test("PostgreSQL and Rust imports check with Postgres.js and reject invalid parameters", (context) => {
  const directory = temporaryDirectory(context, root);
  const entry = join(directory, "main.ts");
  const config = {
    compilerOptions: { strict: true, noEmit: true, module: "nodenext", types: ["node"] },
    contentMappers: [{ package: "@nyayo/sql" }, { package: "@nyayo/rust" }],
  };

  writeFileSync(join(directory, "tsconfig.json"), JSON.stringify(config));
  writeFileSync(join(directory, examples.sql.file), examples.sql.source);
  writeFileSync(join(directory, "tokens.rs"), tokens);
  writeFileSync(
    entry,
    program + "\nrun satisfies { steps: number; used: number } | null; budget satisfies number;",
  );
  run(directory, "node", compiler, "--runExternalCode");

  writeFileSync(entry, program + '\nusage.run(sql, { runId: "wrong" }); run.steps; run?.missing;');

  const errors = failure(directory, "node", compiler, "--runExternalCode");

  assert.match(errors, /TS2322/);
  assert.match(errors, /TS18047/);
  assert.match(errors, /TS2339/);
});

test(
  "PostgreSQL aggregates one run and Rust computes the remaining budget",
  { skip: missing("rustc") },
  (context) => {
    const directory = temporaryDirectory(context, root);

    writeFileSync(join(directory, examples.sql.file), examples.sql.source);
    writeFileSync(join(directory, "tokens.rs"), tokens);
    writeFileSync(
      join(directory, "main.mjs"),
      `
    import { PGlite } from "@electric-sql/pglite";
    import usage from "./usage.sql";
    import { remaining } from "./tokens.rs";
    const database = new PGlite();
    await database.exec("create table agent_steps(run_id int, tokens int); insert into agent_steps values (42, 90000), (42, 35000), (7, 1000)");
    const client = {
      async unsafe(statement, values) {
        return (await database.query(statement, values)).rows;
      }
    };
    const run = await usage.run(client, { runId: 42 });
    const budget = remaining(128_000, run?.used ?? 0);
    await database.close();
    process.stdout.write(JSON.stringify({ run, budget }));
  `,
    );

    const output = run(
      directory,
      "node",
      "--import",
      "@nyayo/sql/register",
      "--import",
      "@nyayo/rust/register",
      "main.mjs",
    );

    assert.deepEqual(JSON.parse(output), { run: { steps: 2, used: 125000 }, budget: 3000 });
  },
);

test("bundled SQL binds values once and preserves quoted text and comments", async (context) => {
  const directory = temporaryDirectory(context, root);
  const statement =
    "select '🙂 :skip' as label, $$:skip$$ as body, :value::text as a, :id::int as b, :value::text as c /* :skip */";

  writeFileSync(join(directory, "query.sql"), statement);
  writeFileSync(
    join(directory, "main.mjs"),
    `
    import query from "./query.sql";
    const client = { unsafe: async (text, values) => [{ text, values }] };
    const parameters = { id: 7, value: "it's fine" };
    const rows = await query.all(client, parameters);
    const empty = await query.run({ unsafe: async () => [] }, parameters);
    process.stdout.write(JSON.stringify({ rows, empty }));
  `,
  );
  await build({
    absWorkingDir: directory,
    entryPoints: ["main.mjs"],
    outfile: "bundle.mjs",
    plugins: [sql()],
    bundle: true,
    format: "esm",
  });

  const text =
    "select '🙂 :skip' as label, $$:skip$$ as body, $1::text as a, $2::int as b, $1::text as c /* :skip */";

  assert.deepEqual(JSON.parse(run(directory, "node", "bundle.mjs")), {
    rows: [{ text, values: ["it's fine", 7] }],
    empty: null,
  });
});

test("the mapper reports unsupported SQL at type check time", (context) => {
  const directory = temporaryDirectory(context, root);

  configureCompiler(directory, "@nyayo/sql");
  writeFileSync(join(directory, "main.ts"), 'import query from "./query.sql"; query;');

  for (const [statement, reason] of [
    ["select :runId as id", /scalar cast/],
    ["select :id::int as id, :id::text as name", /Conflicting casts/],
    ["select 1; select 2", /one SELECT/],
    ["select from where", /syntax error/],
    ["select $1::int as id", /named parameters/],
  ] as const) {
    writeFileSync(join(directory, "query.sql"), statement);
    assert.match(failure(directory, "node", compiler, "--runExternalCode"), reason);
  }
});
