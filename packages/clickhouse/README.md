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

Write a query in `spend.chsql`.

```sql
SELECT toFloat64(ifNull(sum(charge_usd), 0)) AS usd
FROM inference_calls
WHERE key_id = {key:String}
  AND finished_at >= now() - INTERVAL 1 HOUR
```

Call `run` for the first row or `null`.
Call `all` for an array of rows.

```ts
import { createClient } from "@clickhouse/client";
import spend from "./spend.chsql";

const client = createClient();
const hour = await spend.run(client, { key: "ops" });
await client.close();
```

```bash
npx tsc --noEmit --runExternalCode
node --import @nyayo/clickhouse/register main.ts
```

## Types

Use one `SELECT` per file, list columns explicitly and give expressions an alias.
The client sets the output format to `JSONEachRow` and sends parameter values separately.

The mapper reads ClickHouse parameter types from the query.
It supports strings, integers, floats, booleans, dates, UUIDs, IP addresses, identifiers, arrays and nullable values.
Use strings for integers of 64 bits or more to preserve precision.

Type checking needs no database connection.
The mapper infers result types for typed parameters, `count()` and supported conversions such as `toFloat64`.
Columns without a known type are `unknown`.
