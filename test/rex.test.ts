import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { symlinkSync, writeFileSync } from "node:fs";
import { test } from "node:test";
import { examples } from "../tools/code-card/examples.ts";
import { compiler, root, run } from "./support/commands.ts";
import { configureCompiler, temporaryDirectory } from "./support/project.ts";

test("Rex receives unexecuted Lua on stdin with explicit pane and arguments", (context) => {
  const directory = temporaryDirectory(context, root);

  symlinkSync(process.execPath, join(directory, "node"));
  const source = 'return rex.call("session.list")\r\n';

  writeFileSync(join(directory, "layout.lua"), source);
  writeFileSync(
    join(directory, "rex"),
    `#!/usr/bin/env node
    import { readFileSync } from "node:fs";
    console.log(JSON.stringify({ args: process.argv.slice(2), script: readFileSync(0, "utf8") }));
  `,
    { mode: 0o755 },
  );
  writeFileSync(
    join(directory, "main.mjs"),
    `
    import { runScript } from "@nyayo/rex";
    import { source } from "./layout.lua";
    const result = await runScript(source, { session: "s1", block: "b2", args: { name: "a b" } });
    console.log(JSON.stringify(result));
  `,
  );

  const output = execFileSync(process.execPath, ["--import", "@nyayo/rex/register", "main.mjs"], {
    cwd: directory,
    env: { ...process.env, PATH: directory },
    encoding: "utf8",
  });

  assert.deepEqual(JSON.parse(output), {
    args: ["do", "-", "-s", "s1", "-b", "b2", "--args", '{"name":"a b"}', "--json"],
    script: source,
  });
});

test("TypeScript infers the session list in the Rex example", (context) => {
  const directory = temporaryDirectory(context, root);
  const { file, source, usage } = examples.rex;

  configureCompiler(directory, "@nyayo/lua");
  writeFileSync(join(directory, file), source + "\r\n");
  writeFileSync(
    join(directory, "main.ts"),
    `
    ${usage}
    sessions satisfies { session_id: string; label: string }[];
    // @ts-expect-error Rex can return a null list.
    result.sessions.map(session => session.label);
    const other = await runScript('return rex.call("session.list").sessions', agent);
    // @ts-expect-error A script that transforms the response has an unknown shape.
    other.sessions;
    `,
  );
  run(directory, "node", compiler, "--runExternalCode");
});
