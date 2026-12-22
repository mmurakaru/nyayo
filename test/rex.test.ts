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
  const source = 'return rex.call("session.list")';
  const usage = `import { runScript } from "@nyayo/rex";
import { source } from "./sessions.lua";

const agent = { session: "review", block: "agent" };
const result = await runScript(source, agent);
const sessions = result.sessions ?? [];`;

  configureCompiler(directory, "@nyayo/lua");
  writeFileSync(join(directory, "sessions.lua"), source + "\r\n");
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

test("Rex creates, inspects, and calls a custom block", (context) => {
  const directory = temporaryDirectory(context, root);

  symlinkSync(process.execPath, join(directory, "node"));
  writeFileSync(
    join(directory, "rex"),
    `#!/usr/bin/env node
    const args = process.argv.slice(2);
    if (args[0] === "block" && args[1] === "new") {
      console.log(JSON.stringify({ args, block_ids: ["block:notes"] }));
    } else if (args[0] === "block" && args[1] === "inspect") {
      console.log(JSON.stringify({
        args,
        session_id: "s1",
        block: { block_id: "block:notes", label: "notes", creator_name: "demo.notes", flavor: "demo.notes.list" },
        api: { methods: { add: { description: "Add a note." } } },
      }));
    } else {
      console.log(JSON.stringify({ args, count: 1 }));
    }
  `,
    { mode: 0o755 },
  );
  writeFileSync(
    join(directory, "main.mjs"),
    `
    import { callBlock, createBlock, inspectBlock } from "@nyayo/rex";
    const pane = { session: "s1", block: "notes" };
    const created = await createBlock("demo.notes.list", { session: "s1", label: "notes" });
    const inspected = await inspectBlock(pane);
    const added = await callBlock("add", { text: "ship 1.1" }, pane);
    console.log(JSON.stringify({ created, inspected, added }));
  `,
  );

  const output = execFileSync(process.execPath, ["main.mjs"], {
    cwd: directory,
    env: { ...process.env, PATH: directory },
    encoding: "utf8",
  });
  const result = JSON.parse(output);

  assert.equal(result.created, "block:notes");
  assert.deepEqual(result.inspected.args, ["block", "inspect", "-s", "s1", "notes", "--json"]);
  assert.deepEqual(result.added.args, [
    "block",
    "call",
    "-s",
    "s1",
    "-b",
    "notes",
    "add",
    '{"text":"ship 1.1"}',
  ]);
});

test("a typed block handle calls the plugin method", (context) => {
  const directory = temporaryDirectory(context, root);

  symlinkSync(process.execPath, join(directory, "node"));
  writeFileSync(
    join(directory, "rex"),
    `#!/usr/bin/env node
    console.log(JSON.stringify({ args: process.argv.slice(2), count: 1 }));
  `,
    { mode: 0o755 },
  );
  writeFileSync(
    join(directory, "notes.lua"),
    `local Notes = rex.block_type{
  name = "demo.notes.list", title = "Notes" }
Notes.methods.add = {
  description = "Add a note.",
  args = { text = "string" },
  run = function() return { count = 1 } end,
}
Notes.on["paste"] = function() end
function Notes.keys:r() end
`,
  );
  writeFileSync(
    join(directory, "main.mjs"),
    `
    import { block } from "@nyayo/rex";
    import notes from "./notes.lua";
    const notesBlock = block(notes, { session: "s1", block: "notes" });
    const added = await notesBlock.add({ text: "ship 1.1" });
    console.log(JSON.stringify({ name: notes.name, added }));
  `,
  );

  const output = execFileSync(process.execPath, ["--import", "@nyayo/rex/register", "main.mjs"], {
    cwd: directory,
    env: { ...process.env, PATH: directory },
    encoding: "utf8",
  });

  assert.deepEqual(JSON.parse(output), {
    name: "demo.notes.list",
    added: {
      args: ["block", "call", "-s", "s1", "-b", "notes", "add", '{"text":"ship 1.1"}'],
      count: 1,
    },
  });
});

test("TypeScript infers custom block methods from a Lua plugin", (context) => {
  const directory = temporaryDirectory(context, root);
  const { file, source, usage } = examples.rex;

  configureCompiler(directory, "@nyayo/rex");
  writeFileSync(
    join(directory, file),
    `${source}
Notes.on["paste"] = function() end
function Notes.keys:r() end
`,
  );
  writeFileSync(
    join(directory, "main.ts"),
    `
    import type { ScriptValue } from "@nyayo/rex";
    import { events, keys } from "./notes.lua";
    ${usage}
    added satisfies ScriptValue;
    notes.methods.add.args satisfies { text: string };
    notes.name satisfies "demo.notes.list";
    events satisfies readonly ["paste"];
    keys satisfies readonly ["r"];
    notesBlock.add({ text: "ship 1.1" });
    // @ts-expect-error The add method requires a string note.
    notesBlock.add({ text: 1 });
    // @ts-expect-error The plugin has no clear method.
    notesBlock.clear({ text: "ship 1.1" });
    `,
  );
  run(directory, "node", compiler, "--runExternalCode");
});

test("the Rex mapper still exports Lua script text", (context) => {
  const directory = temporaryDirectory(context, root);

  configureCompiler(directory, "@nyayo/rex");
  writeFileSync(join(directory, "sessions.lua"), 'return rex.call("session.list")\n');
  writeFileSync(
    join(directory, "main.ts"),
    `
    import { runScript } from "@nyayo/rex";
    import { source } from "./sessions.lua";
    const agent = { session: "review", block: "agent" };
    const result = await runScript(source, agent);
    const sessions = result.sessions ?? [];
    sessions satisfies { session_id: string; label: string }[];
    `,
  );
  run(directory, "node", compiler, "--runExternalCode");
});
