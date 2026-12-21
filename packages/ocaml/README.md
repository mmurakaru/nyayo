@nyayo/ocaml - call OCaml functions from Node.js.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="OCaml calculates the cache hit rate from 84 hits in 100 requests. TypeScript infers a number." width="100%">
</picture>

## Use

Install `ocamlc` for signature inference and compilation.
Use top-level functions with `int`, `float` or `bool` values.
Integer inputs must fit in 32 signed bits.
Each call starts a new process.

Register the mapper in `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/ocaml" }]
}
```

```bash
pnpm exec tsc --noEmit --runExternalCode
node --import @nyayo/ocaml/register main.ts
```
