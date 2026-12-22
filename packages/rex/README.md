@nyayo/rex - run Lua scripts and call custom blocks in a Rex session.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="TypeScript calls the add method on a Notes block imported from notes.lua. The result has type ScriptValue." width="100%">
</picture>

## Install

```bash
npm install @nyayo/rex @nyayo/lua
```

Install the [Rex CLI](https://www.superlogical.com/rex/docs/automate/lua-scripts).

## Use

Add the Rex mapper to `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/rex" }]
}
```

Write the block plugin in Lua, then call its methods from `main.ts`.

```lua
local Notes = rex.block_type{
  name = "demo.notes.list",
  title = "Notes",
}

Notes.methods.add = {
  args = { text = "string" },
  run = function(_, args)
    return { text = args.text }
  end,
}
```

```ts
import { block } from "@nyayo/rex";
import notes from "./notes.lua";

const pane = { session: "review", block: "notes" };
const notesBlock = block(notes, pane);
const added = await notesBlock.add({ text: "ship 1.1" });
```

`createBlock`, `inspectBlock`, and `callBlock` wrap the Rex CLI.
Lua scripts export `source` for `runScript`.

```bash
node --import @nyayo/rex/register main.ts
```
