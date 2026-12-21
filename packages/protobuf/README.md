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

Register the mapper in `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/protobuf" }]
}
```

```bash
npx tsc --noEmit --runExternalCode
node --import @nyayo/protobuf/register main.ts
```

Import top-level messages from a standalone schema.
Each name exports a TypeScript type and a codec with `encode` and `decode` methods.

```ts
import { InferenceRequest } from "./inference.proto";

const bytes = InferenceRequest.encode({ model: "reviewer", maxTokens: 4096 });
const request = InferenceRequest.decode(bytes);
```

Use camelCase field names, numbers for enums and decimal strings for 64-bit integers.
The mapper supports nested messages, maps and repeated fields.
Schema imports and service clients are outside its scope.
