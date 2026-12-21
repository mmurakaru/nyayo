import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import toml from "@nyayo/toml/vite";
import { rollup } from "rollup";
import { demo, fixtures, run } from "./support/commands.ts";

test("the mapper leaves virtual modules to their owner", async () => {
  const bundle = await rollup({
    input: join(fixtures, "hosts/input.mjs"),
    plugins: [
      toml(),
      {
        name: "settings",
        resolveId(source) {
          if (source.endsWith("settings.toml")) return "virtual:settings.toml";

          return null;
        },
        load(path) {
          if (path === "virtual:settings.toml") return 'export default "override"';

          return null;
        },
      },
    ],
  });

  try {
    const { output } = await bundle.generate({ format: "esm" });

    assert.match(output[0].code, /override/);
  } finally {
    await bundle.close();
  }
});

test("Next.js leaves raw webpack imports to the project loader", () => {
  const directory = join(fixtures, "hosts");

  run(directory, "node", "next-webpack.mjs");

  const raw = run(directory, "node", "dist/query/main.cjs");

  assert.equal(raw, readFileSync(join(demo, "settings.toml"), "utf8").trim());
});
