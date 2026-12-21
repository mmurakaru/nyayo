import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { build } from "esbuild";
import clickhouse from "@nyayo/clickhouse/esbuild";
import { banner, examples } from "../tools/code-card/examples.ts";
import { compiler, failure, missing, root, run } from "./support/commands.ts";
import { configureCompiler, temporaryDirectory } from "./support/project.ts";

test("the ClickHouse banner type-checks against the official client and Rust", (context) => {
  const directory = temporaryDirectory(context, root);
  const entry = join(directory, "main.ts");
  const config = {
    compilerOptions: { strict: true, noEmit: true, module: "nodenext", types: ["node"] },
    contentMappers: [{ package: "@nyayo/clickhouse" }, { package: "@nyayo/rust" }],
  };

  writeFileSync(join(directory, "tsconfig.json"), JSON.stringify(config));
  writeFileSync(join(directory, examples.clickhouse.file), examples.clickhouse.source);
  writeFileSync(join(directory, examples.rust.file), examples.rust.source);
  writeFileSync(
    entry,
    banner + "\nhour satisfies { usd: number } | null; alert satisfies boolean;",
  );
  run(directory, "node", compiler, "--runExternalCode");

  writeFileSync(entry, banner + "\nspend.run(client, { key: 42 }); hour.usd; hour?.missing;");

  const errors = failure(directory, "node", compiler, "--runExternalCode");

  assert.match(errors, /TS2322/);
  assert.match(errors, /TS18047/);
  assert.match(errors, /TS2339/);
});

test(
  "ClickHouse filters inference charges before Rust projects daily spend",
  {
    skip: missing("clickhouse") || missing("rustc"),
  },
  (context) => {
    const directory = temporaryDirectory(context, root);

    writeFileSync(join(directory, examples.clickhouse.file), examples.clickhouse.source);
    writeFileSync(join(directory, examples.rust.file), examples.rust.source);
    writeFileSync(
      join(directory, "main.mjs"),
      `
    import { execFileSync } from "node:child_process";
    import spend from "./spend.chsql";
    import { is_over_budget } from "./budget.rs";
    const setup = "CREATE TABLE inference_calls (key_id String, charge_usd Decimal(10,2), finished_at DateTime) ENGINE = Memory; INSERT INTO inference_calls VALUES ('ops', 11, now()), ('ops', 13.5, now()), ('build', 7, now()), ('ops', 80, now() - INTERVAL 2 HOUR); ";
    const client = {
      async query({ query, query_params, format }) {
        const output = execFileSync("clickhouse", ["local", "--tmp", "--param_key=" + query_params.key, "--query", setup + query + " FORMAT " + format], { encoding: "utf8" });
        return { json: async () => [JSON.parse(output)] };
      }
    };
    const hour = await spend.run(client, { key: "ops" });
    process.stdout.write(JSON.stringify([hour.usd, is_over_budget(hour.usd, 500), is_over_budget(hour.usd, 600)]));
  `,
    );

    const output = run(
      directory,
      "node",
      "--import",
      "@nyayo/clickhouse/register",
      "--import",
      "@nyayo/rust/register",
      "main.mjs",
    );

    assert.deepEqual(JSON.parse(output), [24.5, true, false]);
  },
);

test("bundled ClickHouse queries pass parameters separately and decode the result", async (context) => {
  const directory = temporaryDirectory(context, root);
  const statement =
    "SELECT sku, count() AS sales FROM orders WHERE sku = {sku:String} GROUP BY sku";

  writeFileSync(join(directory, "orders.chsql"), statement);
  writeFileSync(
    join(directory, "main.mjs"),
    `
    import orders from "./orders.chsql";
    const requests = [];
    const client = { async query(options) {
      requests.push(options);
      return { json: async () => requests.length === 1 ? [{sku: "a'b", sales: "3"}] : [] };
    }};
    const rows = await orders.all(client, {sku: "a'b"});
    const empty = await orders.run(client, {sku: "missing"});
    process.stdout.write(JSON.stringify({ rows, empty, request: requests[0] }));
  `,
  );
  await build({
    absWorkingDir: directory,
    entryPoints: ["main.mjs"],
    outfile: "bundle.mjs",
    plugins: [clickhouse()],
    bundle: true,
    format: "esm",
  });

  assert.deepEqual(JSON.parse(run(directory, "node", "bundle.mjs")), {
    rows: [{ sku: "a'b", sales: "3" }],
    empty: null,
    request: {
      query: statement,
      query_params: { sku: "a'b" },
      format: "JSONEachRow",
      clickhouse_settings: { output_format_json_quote_64bit_integers: 1 },
    },
  });
});

test("ClickHouse reports invalid imports while checking types", (context) => {
  const directory = temporaryDirectory(context, root);

  configureCompiler(directory, "@nyayo/clickhouse");
  writeFileSync(join(directory, "main.ts"), 'import query from "./query.chsql"; query;');

  for (const [statement, reason] of [
    ["SELECT {a:String} AS x, {a:UInt32} AS y", /Conflicting ClickHouse types/],
    ["SELECT 1 AS x, 2 AS x", /Duplicate result column/],
    ["SELECT 1; SELECT 2", /one ClickHouse SELECT/],
    ["SELECT 1 AS x FORMAT CSV", /output format/],
    ["DROP TABLE orders", /one ClickHouse SELECT/],
  ] as const) {
    writeFileSync(join(directory, "query.chsql"), statement);
    assert.match(failure(directory, "node", compiler, "--runExternalCode"), reason);
  }
});

test("ClickHouse infers nested parameters and preserves wide integers", (context) => {
  const directory = temporaryDirectory(context, root);
  const statement =
    "SELECT {ids:Array(UInt64)} AS ids, {value:Nullable(UInt32)} AS value, count() AS total FROM orders WHERE region = {region:String} OR city = {region:String}";
  const entry = join(directory, "main.ts");

  configureCompiler(directory, "@nyayo/clickhouse");
  writeFileSync(join(directory, "orders.chsql"), statement);
  writeFileSync(join(directory, "labels.chsql"), "SELECT 'ignore {unused:Bool}' AS label");
  const program = `
    import orders from "./orders.chsql";
    import labels from "./labels.chsql";
    declare const client: Parameters<typeof orders.run>[0];
    const rows = await orders.all(client, { ids: ["9007199254740993"], value: null, region: "east" });
    rows satisfies { ids: string[]; value: number | null; total: string }[];
    await labels.run(client);
  `;

  writeFileSync(entry, program);
  run(directory, "node", compiler, "--runExternalCode");
  writeFileSync(
    entry,
    program + '\norders.run(client, { ids: [1], value: false, region: "east" });',
  );
  assert.match(failure(directory, "node", compiler, "--runExternalCode"), /TS2322/);
});
