@nyayo/clickhouse - import typed ClickHouse queries in TypeScript.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="The ClickHouse query totals one hour of inference charges for a key. TypeScript infers a row with a numeric usd field or null." width="100%">
</picture>

## Install

```bash
npm install @nyayo/clickhouse @clickhouse/client
```

## Use

Add the mapper to `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/clickhouse" }]
}
```

Import [`spend.chsql`](https://github.com/mmurakaru/nyayo/blob/main/packages/README.md#clickhouse) in `main.ts`.

```ts
import { createClient } from "@clickhouse/client";
import spend from "./spend.chsql";

const client = createClient();
const hour = await spend.run(client, { key: "ops" });
await client.close();
```

`run` returns the first row or `null`.
Use `all` for every row.

```bash
node --import @nyayo/clickhouse/register main.ts
```
