@nyayo/yaml - import YAML with literal types.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="TypeScript infers the exact tools available to a review agent." width="100%">
</picture>

## Install

```bash
npm install @nyayo/yaml
```

## Use

Add the mapper to `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/yaml" }]
}
```

Import `agent.yaml` in `main.ts`.

```ts
import config from "./agent.yaml";

const tools = config.agent.tools;
```

Use one YAML document per file.
Quote integers outside the safe JavaScript range.

```bash
node --import @nyayo/yaml/register main.ts
```
