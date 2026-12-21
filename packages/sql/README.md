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

Save the query as `usage.sql`.

```sql
select count(*)::int as steps,
       coalesce(sum(tokens), 0)::int as used
from agent_steps
where run_id = :runId::int
```

Pass a Postgres.js client to `run` for the first row or `null`.
Use `all` for an array of rows.

```ts
import postgres from "postgres";
import usage from "./usage.sql";

const sql = postgres();
const run = await usage.run(sql, { runId: 42 });
await sql.end();
```

```bash
npx tsc --noEmit --runExternalCode
node --import @nyayo/sql/register main.ts
```

## Types

Use one PostgreSQL `SELECT` per file.
Name expressions with `AS` and list each result column explicitly.
The mapper binds named parameters by position and passes values separately to the client.

| Cast                                                                     | TypeScript |
| ------------------------------------------------------------------------ | ---------- |
| `int`, `int2`, `int4`, `integer`, `smallint`, `real`, `float4`, `float8` | `number`   |
| `text`, `varchar`, `uuid`                                                | `string`   |
| `bool`, `boolean`                                                        | `boolean`  |

> [!NOTE]
> Type checking runs without a database connection.
> Use explicit casts on parameters and on result expressions that need a specific type.
> Other columns have type `unknown`.
> Cast results can be `null` unless the mapper recognizes a non-null expression such as `count(*)` or `coalesce(sum(tokens), 0)`.
