@nyayo/zig - call public Zig functions from Node.js.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="The Zig function shouldStop returns a boolean when the agent checks its tool call limit." width="100%">
</picture>

## Use

Use standalone files with `pub fn` and scalar `i32`, `u32`, `f64` or `bool` parameters and results.
The first call runs `zig` and loads a native library.

Register the mapper in `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/zig" }]
}
```

```bash
pnpm exec tsc --noEmit --runExternalCode
node --import @nyayo/zig/register main.ts
```
