@nyayo/core - define a TypeScript content mapper.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="A prompt mapper converts a request to review a diff into a TypeScript module." width="100%">
</picture>

## Use

Use `defineMapper` to declare the file extensions and transform each file into a TypeScript module.
Return diagnostics with source offsets for invalid input.

## Hosts

Export your mapper as the default export of `mapper.ts`.
List its extensions in `typescript.contentMapper.extensions` in `package.json`.
Use the same mapper for TypeScript, Node.js and bundlers.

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

See the [prompt mapper](../../test/fixtures/prompt) for the TypeScript server, Node.js preload and Vite plugin.
