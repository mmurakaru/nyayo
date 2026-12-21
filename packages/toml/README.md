@nyayo/toml - import TOML files with literal types.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="TypeScript infers the exact context limit, token reserve and summarization strategy from agent.toml." width="100%">
</picture>

## Install

```bash
npm install @nyayo/toml
```

## Use

Add the mapper to `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/toml" }]
}
```

Import `agent.toml` in `main.ts`.

```ts
import config from "./agent.toml";

const context = config.context;
```

Dates and times become ISO strings.
Integers outside the safe JavaScript range become `bigint`.

```bash
node --import @nyayo/toml/register main.ts
```
