@nyayo/lua - call Lua functions or import a script as text.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="Lua selects compact when the token budget falls below the reserve. The result has type LuaValue." width="100%">
</picture>

## Install

```bash
npm install @nyayo/lua
```

## Use

Add the mapper to `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/lua" }]
}
```

Import `policy.lua` in `main.ts`.

```ts
import { nextStep } from "./policy.lua";

const action = await nextStep(3000, 4096);
```

Lua calls return promises.
Import `{ source }` to read the script without running it.

```bash
node --import @nyayo/lua/register main.ts
```
