import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import toml from "@nyayo/toml/esbuild";
import { build } from "esbuild";
import { expectedSettings } from "./support/settings.ts";
import { fixtures, missing, root, run } from "./support/commands.ts";

const directory = join(fixtures, "hosts");
const vite = join(root, "node_modules/.bin/vite");

test("esbuild bundles TOML", async () => {
  const result = await build({
    absWorkingDir: directory,
    plugins: [toml()],
    entryPoints: ["input.mjs"],
    bundle: true,
    write: false,
  });
  const [bundle] = result.outputFiles;

  assert.ok(bundle);

  const settings = run(directory, "node", "--eval", bundle.text);

  assert.deepEqual(JSON.parse(settings), expectedSettings);
});

test("Bun.build bundles TOML for Node.js", { skip: missing("bun") }, () => {
  const bundle = run(directory, "bun", "bun-build.mjs");
  const settings = run(directory, "node", "--input-type=module", "--eval", bundle);

  assert.deepEqual(JSON.parse(settings), expectedSettings);
});

for (const [name, command, entry, output] of [
  ["Vite", vite, "build", "dist/vite/input.js"],
  ["Rollup", "node", "rollup.mjs", "dist/rollup.mjs"],
  ["Rolldown", "node", "rolldown.mjs", "dist/rolldown.mjs"],
  ["webpack", "node", "webpack.mjs", "dist/webpack/main.cjs"],
] as const) {
  test(`${name} bundles TOML`, () => {
    run(directory, command, entry);

    const settings = run(directory, "node", output);

    assert.deepEqual(JSON.parse(settings), expectedSettings);
  });
}
