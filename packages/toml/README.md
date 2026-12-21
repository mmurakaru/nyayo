@nyayo/toml - import TOML files with literal types.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="TypeScript infers the exact context limit, token reserve and summarization strategy from agent.toml." width="100%">
</picture>

## Use

TypeScript infers literal types from tables, arrays and scalar values.
Dates and times become ISO strings.
Integers outside the safe JavaScript range become `bigint`.

Register the mapper in `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/toml" }]
}
```

```bash
pnpm exec tsc --noEmit --runExternalCode
node --import @nyayo/toml/register main.ts
```
