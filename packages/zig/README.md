@nyayo/zig - call public Zig functions from Node.js.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="The Zig function shouldStop returns a boolean when the agent checks its tool call limit." width="100%">
</picture>

## Install

```bash
npm install @nyayo/zig
```

The first call compiles the module with `zig`.

## Use

Add the mapper to `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/zig" }]
}
```

Import `tool_loop.zig` in `main.ts`.

```ts
import { shouldStop } from "./tool_loop.zig";

const toolCalls = 12;
const exhausted = shouldStop(toolCalls, 12);
```

Use `pub fn` with `i32`, `u32`, `f64` or `bool` values.

```bash
node --import @nyayo/zig/register main.ts
```
