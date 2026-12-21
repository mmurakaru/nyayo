# Content mappers

Use Node.js 24 or later with TypeScript 7.1 or later in an ES module project.
Install the mapper for each file type you use.
Add its package name to `contentMappers` in [tsconfig.json](../test/fixtures/languages/tsconfig.json).

| Package                           | File                                          | Exports                                            | Requirements                           |
| --------------------------------- | --------------------------------------------- | -------------------------------------------------- | -------------------------------------- |
| [`@nyayo/clickhouse`](clickhouse) | [`.chsql`](clickhouse)                        | ClickHouse queries with typed parameters           | ClickHouse client at execution time    |
| [`@nyayo/sql`](sql)               | [`.sql`](sql)                                 | Parameterized PostgreSQL queries                   | Postgres.js at execution time          |
| [`@nyayo/toml`](toml)             | [`.toml`](../demo/settings.toml)              | Default object with literal types                  | No extra tools                         |
| [`@nyayo/csv`](csv)               | `.csv`                                        | Read-only rows with string fields                  | No extra tools                         |
| [`@nyayo/go`](go)                 | `.go`                                         | Exported functions                                 | Go 1.18 or later                       |
| [`@nyayo/graphql`](graphql)       | `.graphql`, `.gql`                            | Typed documents, variables and results             | A local `schema.graphql`               |
| [`@nyayo/markdown`](markdown)     | `.md`, `.markdown`                            | Body text and typed YAML frontmatter               | No extra tools                         |
| [`@nyayo/protobuf`](protobuf)     | `.proto`                                      | Typed message codecs                               | No extra tools                         |
| [`@nyayo/python`](python)         | `.py`                                         | Async calls with typed arguments and results       | Node.js and `python3`                  |
| [`@nyayo/yaml`](yaml)             | `.yaml`, `.yml`                               | Read-only literal values                           | No extra tools                         |
| [`@nyayo/lua`](lua)               | [`.lua`](../test/fixtures/languages/math.lua) | Global functions and functions in a returned table | Includes a Lua runtime                 |
| [`@nyayo/rust`](rust)             | [`.rs`](../test/fixtures/languages/math.rs)   | Public functions                                   | `rustc`                                |
| [`@nyayo/ocaml`](ocaml)           | [`.ml`](../test/fixtures/languages/math.ml)   | Top-level functions                                | `ocamlc` for type checks and execution |
| [`@nyayo/zig`](zig)               | [`.zig`](../test/fixtures/languages/math.zig) | Public functions                                   | `zig`                                  |

> [!WARNING]
> Only import code you trust.
> Native functions run inside Node.js and can terminate the process.

Run the [example](../test/fixtures/languages/main.ts) from the repository root after `pnpm build`.

```bash
pnpm exec tsc --runExternalCode -p test/fixtures/languages
node --import @nyayo/lua/register --import @nyayo/rust/register --import @nyayo/ocaml/register --import @nyayo/zig/register test/fixtures/languages/main.ts
```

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

## Limitations

Use standalone source files.
Rust and Zig compile a shared library on the first call.
They support `i32`, `u32`, `f64` and `bool`.
OCaml supports `int` with signed 32-bit inputs, `float` and `bool`.
It compiles once per module and starts a fresh process for each call.

Lua functions return promises.
TypeScript checks the argument count and accepts strings, numbers, booleans, `null` and `undefined`.
Import `source` to get the script text without executing it.

## Rex

Install `@nyayo/lua` and `@nyayo/rex`.
Register the Lua mapper in TypeScript and preload `@nyayo/rex/register` in Node.js.
The [Rex CLI](https://www.superlogical.com/rex/docs/automate/lua-scripts) reads the script from standard input.

```ts
import { runScript } from "@nyayo/rex";
import { source } from "./layout.lua";

await runScript(source, { session: "work", block: "editor", args: { branch: "main" } });
```

Use the session and block identifiers for the target pane.
