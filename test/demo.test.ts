import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { expectedSettings } from "./support/settings.ts";
import { temporaryDirectory } from "./support/project.ts";
import { demo, failure, run } from "./support/commands.ts";

const compiler = join(demo, "node_modules/typescript/bin/tsc");

function assertRendered(html: string) {
  const { name, server } = expectedSettings;

  assert.ok(html.includes(`<h1>${name}</h1>`), "Missing project name");
  assert.ok(
    html.includes(`<output>${server.host}:${server.port}</output>`),
    "Missing server address",
  );
}

test("Vitest and TypeScript agree on the port", () => {
  run(demo, "node", compiler, "--runExternalCode");
  run(demo, "pnpm", "test");
});

test("TanStack Start renders the TOML settings", () => {
  const directory = join(demo, "tanstack-start");

  run(demo, "pnpm", "run", "build:tanstack-start");
  run(directory, "node", compiler, "--runExternalCode");

  const html = run(
    directory,
    "node",
    "--input-type=module",
    "-e",
    `
    import server from "./dist/server/server.js";

    const response = await server.fetch(new Request("http://localhost/"));

    if (!response.ok) throw new Error(await response.text());

    console.log(await response.text());
  `,
  );

  assertRendered(html);
});

for (const bundler of ["turbopack", "webpack"]) {
  test(`Next.js renders both components with ${bundler}`, () => {
    const output = join(demo, "next/.next");
    const flags = bundler === "webpack" ? ["--webpack"] : [];

    rmSync(output, { recursive: true, force: true });
    run(demo, "pnpm", "run", "build:next", ...flags);

    const html = readFileSync(join(output, "server/app/index.html"), "utf8");

    assertRendered(html);
  });
}

test("Next.js stops a production build on a TOML type error", (context) => {
  const directory = temporaryDirectory(context, demo);
  const template = join(demo, "next");

  mkdirSync(join(directory, "app"));

  for (const file of ["next.config.ts", "tsconfig.json", "app/layout.tsx"]) {
    copyFileSync(join(template, file), join(directory, file));
  }

  writeFileSync(
    join(directory, "app/page.tsx"),
    `
      import settings from "../../settings.toml";

      export default function Page() {
        const port: 80 = settings.server.port;
        return <main>{port}</main>;
      }
    `,
  );

  const next = join(demo, "node_modules/next/dist/bin/next");
  const output = failure(directory, "node", next, "build");

  assert.match(output, /TS2322: Type '8080' is not assignable to type '80'/);
});
