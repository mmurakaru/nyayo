@nyayo/sql - import PostgreSQL queries in TypeScript.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="The usage.sql query counts agent steps and sums tokens. TypeScript infers a numeric runId parameter and a row with numeric steps and used fields, or null." width="100%">
</picture>

## Install

```bash
npm install @nyayo/sql postgres
```

## Use

Add the mapper to `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/sql" }]
}
```

Import [`usage.sql`](https://github.com/mmurakaru/nyayo/blob/main/packages/README.md#postgresql) in `main.ts`.

```ts
import postgres from "postgres";
import usage from "./usage.sql";

const sql = postgres();
const run = await usage.run(sql, { runId: 42 });
await sql.end();
```

`run` returns the first row or `null`.
Use `all` for every row.

```bash
node --import @nyayo/sql/register main.ts
```
