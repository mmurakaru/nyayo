# Content mappers

Use Node.js 24 or later and TypeScript 7.1 or later in an ES module project.
Choose a package for each file type.

| package                           | files              | requires                     |
| --------------------------------- | ------------------ | ---------------------------- |
| [`@nyayo/clickhouse`](clickhouse) | `.chsql`           | ClickHouse client            |
| [`@nyayo/csv`](csv)               | `.csv`             | No extra tools               |
| [`@nyayo/go`](go)                 | `.go`              | Go 1.18 or later             |
| [`@nyayo/graphql`](graphql)       | `.graphql`, `.gql` | [`schema.graphql`](#graphql) |
| [`@nyayo/lua`](lua)               | `.lua`             | No extra tools               |
| [`@nyayo/markdown`](markdown)     | `.md`, `.markdown` | No extra tools               |
| [`@nyayo/ocaml`](ocaml)           | `.ml`              | `ocamlc`                     |
| [`@nyayo/protobuf`](protobuf)     | `.proto`           | No extra tools               |
| [`@nyayo/python`](python)         | `.py`              | Python 3.10+                 |
| [`@nyayo/rust`](rust)             | `.rs`              | `rustc`                      |
| [`@nyayo/sql`](sql)               | `.sql`             | Postgres.js                  |
| [`@nyayo/toml`](toml)             | `.toml`            | No extra tools               |
| [`@nyayo/yaml`](yaml)             | `.yaml`, `.yml`    | No extra tools               |
| [`@nyayo/zig`](zig)               | `.zig`             | `zig`                        |

## Type checking

Add the packages to `contentMappers` in [tsconfig.json](../test/fixtures/languages/tsconfig.json).

```bash
npx tsc --noEmit --runExternalCode
```

> [!NOTE]
> TypeScript runs mapper code during type checking.
> Only enable mappers you trust.

## Node.js

Preload both mappers for the [gateway example](../README.md#use).

```bash
node --import @nyayo/clickhouse/register --import @nyayo/rust/register main.ts
```

Use [Rex](rex) to run Lua scripts and call custom blocks in a session.

## Bundlers

Use one plugin per mapper.
For example, configure Vite to import Lua and OCaml in a Node.js server build.

```ts
import lua from "@nyayo/lua/vite";
import ocaml from "@nyayo/ocaml/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [lua(), ocaml()],
  ssr: { external: ["@nyayo/lua", "@nyayo/ocaml"] },
});
```

Keep the runtime packages installed on the server.
For esbuild, use `platform: "node"`, `format: "esm"` and `packages: "external"`.

## Language runtimes

Only run code you trust.
Rust and Zig load native libraries into Node.js.

| language                    | supported types                                   | execution            |
| --------------------------- | ------------------------------------------------- | -------------------- |
| [Go](go)                    | `int`, `int32`, `uint32`, `float64`, `bool`       | New process per call |
| [Lua](lua)                  | Strings, numbers, booleans, `null`, `undefined`   | Embedded runtime     |
| [OCaml](ocaml)              | `int`, `float`, `bool`                            | New process per call |
| [Python](python)            | Scalars, lists, string-keyed dictionaries, unions | New process per call |
| [Rust](rust) and [Zig](zig) | `i32`, `u32`, `f64`, `bool`                       | Native library       |

Go and OCaml compile once per module.
Keep `int` inputs in the signed 32-bit range.
Go functions take positional arguments and return one value.

Lua exports global functions and functions in a returned table.
Python supports positional parameters with trailing defaults.
Use `int`, `float`, `bool`, `str` and `None` for scalar annotations.
Prefix private Python helpers with `_` and keep `@nyayo/python` external in server bundles.

## GraphQL

Put one named operation and its fragments in each file.
For the [trace query](graphql), save this schema as `schema.graphql` in the same directory.

```graphql
type Query {
  trace(id: ID!): Trace
}

type Trace {
  tokens: Int!
}
```

Rebuild after schema changes.

## Protobuf

Use a standalone schema with top-level messages.
The mapper supports nested messages, maps and repeated fields.
Use camelCase field names, numbers for enums and decimal strings for 64-bit integers.
The mapper does not resolve schema imports or generate service clients.

## Database queries

Use one `SELECT` per file.
List columns explicitly and give expressions an alias.
Type checking works without a database connection.
Both clients receive parameter values separately from the query.

### PostgreSQL

Save this [PostgreSQL](sql) query as `usage.sql`.

```sql
select count(*)::int as steps,
       coalesce(sum(tokens), 0)::int as used
from agent_steps
where run_id = :runId::int
```

Cast each named parameter to set its TypeScript type.

| Cast                                                                     | TypeScript |
| ------------------------------------------------------------------------ | ---------- |
| `int`, `int2`, `int4`, `integer`, `smallint`, `real`, `float4`, `float8` | `number`   |
| `text`, `varchar`, `uuid`                                                | `string`   |
| `bool`, `boolean`                                                        | `boolean`  |

Columns without a known type are `unknown`.
A cast result can be `null` unless the mapper recognizes a non-null expression such as `count(*)` or `coalesce(sum(tokens), 0)`.

### ClickHouse

Save this [ClickHouse](clickhouse) query as `spend.chsql`.

```sql
SELECT toFloat64(ifNull(sum(charge_usd), 0)) AS usd
FROM inference_calls
WHERE key_id = {key:String}
  AND finished_at >= now() - INTERVAL 1 HOUR
```

The mapper reads ClickHouse parameter types from the query.
It supports strings, integers, floats, booleans, dates, UUIDs, IP addresses, identifiers, arrays and nullable values.
Use strings for integers of 64 bits or more to preserve precision.

The mapper infers result types for typed parameters, `count()` and conversions such as `toFloat64`.
Other columns have type `unknown`.
The client uses `JSONEachRow` for results.

## Custom mappers

Save your [mapper](core) as the default export of `mapper.ts`.
Return diagnostics with source offsets for invalid input.
List the file extensions in `typescript.contentMapper.extensions` in `package.json`.

```ts
import { createHosts, type Hosts } from "@nyayo/core/hosts";
import manifest from "../package.json" with { type: "json" };

export const { vite, esbuild, withNyayo, loader }: Hosts = createHosts(
  manifest,
  new URL("./mapper.js", import.meta.url),
);
```

Expose `vite`, `esbuild` and `withNyayo` as the default exports of `/vite`, `/esbuild` and `/next`.
Expose `loader` as the default export of both `/webpack` and `/turbopack`.
