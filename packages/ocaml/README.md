@nyayo/ocaml - call OCaml functions from Node.js.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="OCaml calculates the cache hit rate from 84 hits in 100 requests. TypeScript infers a number." width="100%">
</picture>

## Install

```bash
npm install @nyayo/ocaml
```

Install `ocamlc` to infer types and compile the module.

## Use

Add the mapper to `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/ocaml" }]
}
```

Import `cache.ml` in `main.ts`.

```ts
import { hit_rate } from "./cache.ml";

const cacheHitRate = hit_rate(84, 100);
```

Use top-level functions with `int`, `float` or `bool` values.
Integer inputs must fit in 32 signed bits.

```bash
node --import @nyayo/ocaml/register main.ts
```
