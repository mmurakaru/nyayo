nyayo - typescript content mappers.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/banner-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset=".github/assets/banner-light.svg">
  <img src=".github/assets/banner-light.svg" alt="TypeScript reads the last hour of gateway spend from ClickHouse. Rust checks whether that rate would exceed the daily budget. The hover shows const alert: boolean." width="100%">
</picture>

## Install

```bash
npm install @nyayo/clickhouse @nyayo/rust
```

## Use

Add both mappers to `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/clickhouse" }, { "package": "@nyayo/rust" }]
}
```

Import [ClickHouse](packages/clickhouse) and [Rust](packages/rust) in `main.ts`.

```ts
import { is_over_budget } from "./budget.rs";
import { createClient } from "@clickhouse/client";
import spend from "./spend.chsql";

const client = createClient();
const hour = await spend.run(client, { key: "ops" });
const alert = is_over_budget(hour?.usd ?? 0, 500);
```

## Packages

| package                                    | description                                  |
| ------------------------------------------ | -------------------------------------------- |
| [`@nyayo/core`](packages/core)             | Create content mappers and host integrations |
| [`@nyayo/clickhouse`](packages/clickhouse) | Run typed ClickHouse queries                 |
| [`@nyayo/csv`](packages/csv)               | Import CSV rows with typed columns           |
| [`@nyayo/go`](packages/go)                 | Call exported Go functions                   |
| [`@nyayo/graphql`](packages/graphql)       | Import typed GraphQL operations              |
| [`@nyayo/lua`](packages/lua)               | Call Lua functions or import script text     |
| [`@nyayo/markdown`](packages/markdown)     | Import Markdown and typed frontmatter        |
| [`@nyayo/ocaml`](packages/ocaml)           | Call OCaml functions                         |
| [`@nyayo/protobuf`](packages/protobuf)     | Encode and decode Protocol Buffers           |
| [`@nyayo/python`](packages/python)         | Call annotated Python functions              |
| [`@nyayo/rust`](packages/rust)             | Call Rust functions                          |
| [`@nyayo/sql`](packages/sql)               | Run typed PostgreSQL queries                 |
| [`@nyayo/toml`](packages/toml)             | Import TOML with literal types               |
| [`@nyayo/yaml`](packages/yaml)             | Import YAML with literal types               |
| [`@nyayo/zig`](packages/zig)               | Call Zig functions                           |
| [`@nyayo/rex`](packages/rex)               | Run Lua scripts in Rex sessions              |

[MIT](LICENSE)
