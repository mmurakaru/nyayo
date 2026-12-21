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

Add the mapper to `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/csv" }]
}
```

Import `evals.csv` in `main.ts`.

```ts
import cases from "./evals.csv";

const labels = cases.map((row) => row.expected);
```

Use unique, non-empty column names.
Fields stay strings, so `001` keeps its leading zeros.

```bash
node --import @nyayo/csv/register main.ts
```
