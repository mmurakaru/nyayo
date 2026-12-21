@nyayo/rust - call public Rust functions from Node.js.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="Rust checks whether the hourly spend rate would exceed the daily budget. TypeScript infers a boolean." width="100%">
</picture>

## Use

Use standalone files with `pub fn` and scalar `i32`, `u32`, `f64` or `bool` parameters and results.
The first call runs `rustc` and loads a native library.

Register the mapper in `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/rust" }]
}
```

```bash
pnpm exec tsc --noEmit --runExternalCode
node --import @nyayo/rust/register main.ts
```
