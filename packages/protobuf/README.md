@nyayo/protobuf - encode and decode Protocol Buffers in TypeScript.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="TypeScript encodes an inference request as a Uint8Array." width="100%">
</picture>

## Install

```bash
npm install @nyayo/protobuf
```

## Use

Add the mapper to `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/protobuf" }]
}
```

Import `inference.proto` in `main.ts`.

```ts
import { InferenceRequest } from "./inference.proto";

const input = { model: "reviewer", maxTokens: 4096 };
const bytes = InferenceRequest.encode(input);
```

Each top-level message exports a TypeScript type and a [codec](https://github.com/mmurakaru/nyayo/blob/main/packages/README.md#protobuf).
Use `InferenceRequest.decode(bytes)` to read the message.

```bash
node --import @nyayo/protobuf/register main.ts
```
