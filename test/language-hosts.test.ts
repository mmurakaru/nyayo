import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { build } from "esbuild";
import { build as buildWithVite } from "vite";
import lua from "@nyayo/lua/vite";
import ocaml from "@nyayo/ocaml/vite";
import rust from "@nyayo/rust/vite";
import zig from "@nyayo/zig/vite";
import luaEsbuild from "@nyayo/lua/esbuild";
import ocamlEsbuild from "@nyayo/ocaml/esbuild";
import rustEsbuild from "@nyayo/rust/esbuild";
import zigEsbuild from "@nyayo/zig/esbuild";
import { fixtures, missing, root, run } from "./support/commands.ts";
import { temporaryDirectory } from "./support/project.ts";

const directory = join(fixtures, "languages");
const skip = missing("rustc") || missing("ocamlc") || missing("zig");

test("Vite builds a server module with four language mappers", { skip }, async (context) => {
  const output = temporaryDirectory(context, root);

  await buildWithVite({
    root: directory,
    configFile: false,
    logLevel: "error",
    plugins: [lua(), ocaml(), rust(), zig()],
    ssr: { external: ["@nyayo/lua", "@nyayo/ocaml", "@nyayo/rust", "@nyayo/zig"] },
    build: { ssr: "main.ts", outDir: output },
  });

  assert.deepEqual(JSON.parse(run(output, "node", "main.js")), [42, true, 5]);
});

test("esbuild builds a server module with four language mappers", { skip }, async (context) => {
  const output = temporaryDirectory(context, root);

  await build({
    absWorkingDir: directory,
    plugins: [luaEsbuild(), ocamlEsbuild(), rustEsbuild(), zigEsbuild()],
    entryPoints: ["main.ts"],
    bundle: true,
    packages: "external",
    platform: "node",
    format: "esm",
    outdir: output,
  });

  assert.deepEqual(JSON.parse(run(output, "node", "main.js")), [42, true, 5]);
});

test("Next.js composes mapper rules for webpack and Turbopack", async () => {
  const { default: withLua } = await import("@nyayo/lua/next");
  const { default: withRust } = await import("@nyayo/rust/next");
  const { default: withPython } = await import("@nyayo/python/next");
  const configuration = withPython(withLua(withRust()));
  const webpack = configuration.webpack(
    { module: { rules: [] } },
    { dir: directory, dev: false, isServer: true },
  );

  const checks = [
    ["math.lua", "lua"],
    ["math.rs", "rust"],
    ["math.py", "python"],
  ] as const;

  await Promise.all(
    checks.map(async ([file, name]) => {
      if (name === "python" && missing("python3")) return;

      const resourcePath = join(directory, file);
      const rule = webpack.module.rules.find((candidate) => candidate.test.test(file));
      const extension = file.slice(file.lastIndexOf("."));
      const turbopack = configuration.turbopack.rules[`*${extension}`];

      assert.ok(rule);
      assert.ok(turbopack);
      await Promise.all(
        [rule.use, ...turbopack.loaders].map(async (entry) => {
          const { default: loader } = await import(entry);
          const code = await loader.call({ resourcePath }, readFileSync(resourcePath, "utf8"));

          assert.ok(code.includes(`@nyayo/${name}/runtime`));
        }),
      );
    }),
  );
});
