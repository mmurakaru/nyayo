@nyayo/lua - call Lua functions or import a script as text.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="Lua selects compact when the token budget falls below the reserve. The result has type LuaValue." width="100%">
</picture>

## Use

Use global functions or functions in a returned table.
Calls return promises and accept scalar values.
Import `{ source }` to read the script without running it.

Register the mapper in `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/lua" }]
}
```

```bash
pnpm exec tsc --noEmit --runExternalCode
node --import @nyayo/lua/register main.ts
```
