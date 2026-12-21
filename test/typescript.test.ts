import assert from "node:assert/strict";
import { copyFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { defineMapper } from "@nyayo/core";
import { compiler, demo, failure, fixtures, run } from "./support/commands.ts";
import { mapperProject, temporaryDirectory } from "./support/project.ts";

for (const extensions of [undefined, [".prompt"]]) {
  const declaration = extensions ? "tsconfig" : "package manifest";

  test(`TypeScript uses the extensions in the ${declaration}`, (context) => {
    const directory = mapperProject(context, undefined, extensions);
    const entry = join(directory, "main.ts");

    writeFileSync(
      entry,
      'import data from "./review.prompt"; data.text satisfies "Review this diff.";',
    );
    run(directory, "node", compiler, "--runExternalCode");
    writeFileSync(entry, 'import data from "./review.prompt"; data.text satisfies "other";');

    const error = failure(directory, "node", compiler, "--runExternalCode");

    assert.match(error, /TS1360/);
  });
}

test("TypeScript identifies errors in generated modules", (context) => {
  const directory = mapperProject(
    context,
    `transform() {
    return { code: 'const value: number = "one"; export default value;' };
  }`,
  );

  assert.match(failure(directory, "node", compiler, "--runExternalCode"), /review\.prompt.*TS2322/);
});

test("TypeScript and Node report unsupported syntax", (context) => {
  const directory = mapperProject(
    context,
    `transform() {
    return { code: "export enum Color { Red }" };
  }`,
  );
  const diagnostic = failure(directory, "node", compiler, "--runExternalCode");
  const runtime = failure(directory, "node", "--import", "@example/prompt/register", "main.ts");

  assert.match(diagnostic, /review\.prompt\(1,1\): error prompt1: .*TypeScript enum/);
  assert.match(runtime, /ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX/);
});

test("TypeScript exposes a mapper exception as a diagnostic", (context) => {
  const directory = mapperProject(context, 'transform() { throw new Error("no parser"); }');
  const error = failure(directory, "node", compiler, "--runExternalCode");

  assert.match(error, /review\.prompt\(1,1\): error prompt1: transform threw: no parser/);
});

test("the adapters satisfy the host types and reject invalid Next.js options", (context) => {
  const directory = temporaryDirectory(context, demo);
  const entry = join(directory, "check.ts");
  const options = [
    "--ignoreConfig",
    "--noEmit",
    "--module",
    "NodeNext",
    "--strict",
    "--exactOptionalPropertyTypes",
    "--skipLibCheck",
    "--types",
    "node",
    entry,
  ];

  copyFileSync(join(fixtures, "hosts/host-types.ts"), entry);
  run(directory, "node", compiler, ...options);
  writeFileSync(
    entry,
    `
    import withNyayo from "@nyayo/toml/next";
    withNyayo({ typescript: { ignoreBuildErrors: "yes" } });
  `,
  );

  assert.match(failure(directory, "node", compiler, ...options), /not assignable to type 'boolean/);
});

test("mapper definitions reject TypeScript registration conflicts", () => {
  const mapper = {
    name: "settings",
    extensions: [".settings"],
    transform: () => ({ code: "export {};" }),
  };

  assert.throws(() => defineMapper({ ...mapper, name: "TsC" }), /reserves/);
  assert.throws(() => defineMapper({ ...mapper, extensions: [".config.JS"] }), /already handles/);
  assert.throws(() => defineMapper({ ...mapper, extensions: [".x", ".X"] }), /more than once/);
});
