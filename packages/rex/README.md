@nyayo/rex - run Lua scripts in a Rex session.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="TypeScript runs a Lua script from a review agent pane to list Rex sessions. The list has type Session[]." width="100%">
</picture>

## Install

```bash
npm install @nyayo/rex @nyayo/lua
```

Install the [Rex CLI](https://www.superlogical.com/rex/docs/automate/lua-scripts).

## Use

Add the Lua mapper to `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/lua" }]
}
```

Use the session and block IDs of your target pane in `main.ts`.

```ts
import { runScript } from "@nyayo/rex";
import { source } from "./sessions.lua";

const agent = { session: "review", block: "agent" };
const result = await runScript(source, agent);
const sessions = result.sessions ?? [];
```

The Rex preload reads the Lua source without executing it locally.

```bash
node --import @nyayo/rex/register main.ts
```
