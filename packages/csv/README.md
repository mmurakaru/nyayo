@nyayo/csv - import CSV rows with typed columns.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="TypeScript infers a string array from the expected labels in an evaluation dataset." width="100%">
</picture>

## Install

```bash
npm install @nyayo/csv
```

## Use

Use a header row with unique, non-empty column names.
Fields stay strings, so identifiers keep leading zeros.
Quote fields that contain commas or line breaks.

Register the mapper in `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/csv" }]
}
```

```bash
npx tsc --noEmit --runExternalCode
node --import @nyayo/csv/register main.ts
```
