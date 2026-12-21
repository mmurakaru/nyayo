@nyayo/go - call exported Go functions from Node.js.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="Go checks whether an agent should compact its context. TypeScript infers a boolean." width="100%">
</picture>

## Install

```bash
npm install @nyayo/go
```

## Use

Install Go 1.18 or later and register the mapper in `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/go" }]
}
```

```bash
npx tsc --noEmit --runExternalCode
node --import @nyayo/go/register main.ts
```

Use a standalone file with standard library imports and no `main` function.
Export functions with positional arguments and one result.
Supported types are `int`, `int32`, `uint32`, `float64` and `bool`.
Keep `int` inputs in the signed 32-bit range.

The first call compiles the file.
Each call runs the executable in a fresh process.
Only call code you trust.
