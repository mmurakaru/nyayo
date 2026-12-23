import assert from "node:assert/strict";
import { symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { expectedSettings } from "./support/settings.ts";
import { demo, run } from "./support/commands.ts";
import { mapperProject } from "./support/project.ts";
import { fetchWorker } from "./support/serve.ts";

for (const mode of ["dev", "preview"] as const) {
  test(`Cloudflare Workers loads the shared settings in ${mode}`, () => {
    if (mode === "preview") run(demo, "pnpm", "run", "build:cloudflare-worker");

    const response = fetchWorker(join(demo, "cloudflare-worker"), mode);

    assert.deepEqual(JSON.parse(response), expectedSettings);
  });
}

test("a mapper can claim text files before Cloudflare handles them", (context) => {
  const directory = mapperProject(
    context,
    `transform(source) {
    return { code: "export default " + JSON.stringify(source.trim().split("\\n")) };
  }`,
    [".txt"],
  );

  for (const dependency of ["vite", "@cloudflare", "cf"]) {
    symlinkSync(
      join(demo, "node_modules", dependency),
      join(directory, "node_modules", dependency),
    );
  }

  writeFileSync(join(directory, "package.json"), JSON.stringify({ type: "module" }));
  writeFileSync(join(directory, "note.txt"), "one\ntwo\n");
  writeFileSync(
    join(directory, "worker.ts"),
    `
    import lines from "./note.txt";
    export default { fetch: () => Response.json(lines) };
  `,
  );
  writeFileSync(
    join(directory, "cloudflare.config.ts"),
    `
    import { defineConfig } from "cf/config";
    export default defineConfig({
      worker: {
        name: "notes",
        entrypoint: "./worker.ts",
        compatibilityDate: "2026-10-01",
      },
    });
  `,
  );
  writeFileSync(
    join(directory, "vite.config.ts"),
    `
    import { cloudflare } from "@cloudflare/vite-plugin";
    import mapper from "@example/prompt/vite";
    export default { plugins: [mapper(), cloudflare()] };
  `,
  );

  assert.deepEqual(JSON.parse(fetchWorker(directory, "dev")), ["one", "two"]);
});
