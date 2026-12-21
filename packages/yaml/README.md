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

Import one YAML document per file.
The default export preserves nested mappings, lists and scalar literals.
Quote integers outside the safe JavaScript range.

Register the mapper in `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/yaml" }]
}
```

```bash
npx tsc --noEmit --runExternalCode
node --import @nyayo/yaml/register main.ts
```
