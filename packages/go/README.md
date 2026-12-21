@nyayo/go - call exported Go functions from Node.js.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="Go checks whether an agent should compact its context. TypeScript infers a boolean." width="100%">
</picture>

## Install

```bash
npm install @nyayo/go
```

Install Go 1.18 or later.

## Use

Add the mapper to `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/go" }]
}
```

Import `context.go` in `main.ts`.

```ts
import { ShouldCompact } from "./context.go";

const compact = ShouldCompact(118_000, 128_000);
```

Use a standalone file with standard library imports and no `main` function.
Each call runs in a new process.

```bash
node --import @nyayo/go/register main.ts
```
