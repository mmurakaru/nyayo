@nyayo/core - define a TypeScript content mapper.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="A prompt mapper converts a request to review a diff into a TypeScript module." width="100%">
</picture>

## Install

```bash
npm install @nyayo/core
```

## Use

Define the `.prompt` mapper in `prompt.ts`.

```ts
import { defineMapper } from "@nyayo/core";

export default defineMapper({
  name: "prompt",
  extensions: [".prompt"],
  transform(source) {
    const prompt = JSON.stringify(source.trim());
    return { code: "export default " + prompt };
  },
});
```

Transform a prompt in `main.ts`.

```ts
import mapper from "./prompt.ts";

const result = mapper.transform("Review this diff.");
```

See the [prompt mapper](https://github.com/mmurakaru/nyayo/tree/main/test/fixtures/prompt) for TypeScript, Node.js and Vite.
Use [`createHosts`](https://github.com/mmurakaru/nyayo/blob/main/packages/README.md#custom-mappers) to add bundler support.
