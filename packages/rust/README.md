@nyayo/rust - call public Rust functions from Node.js.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="Rust checks whether the hourly spend rate would exceed the daily budget. TypeScript infers a boolean." width="100%">
</picture>

## Install

```bash
npm install @nyayo/rust
```

The first call compiles the module with `rustc`.

## Use

Add the mapper to `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/rust" }]
}
```

Import `budget.rs` in `main.ts`.

```ts
import { is_over_budget } from "./budget.rs";

const alert = is_over_budget(24.5, 500);
```

Use `pub fn` with `i32`, `u32`, `f64` or `bool` values.

```bash
node --import @nyayo/rust/register main.ts
```
