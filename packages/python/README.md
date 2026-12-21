@nyayo/python - call annotated Python functions.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="Python ranks retrieval scores and TypeScript infers a number array." width="100%">
</picture>

## Install

```bash
npm install @nyayo/python
```

Use Python 3.10 or later with `python3` on your path.

## Use

Add the mapper to `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/python" }]
}
```

Import `retrieval.py` in `main.ts`.

```ts
import { top_scores } from "./retrieval.py";

const scores = await top_scores([0.71, 0.96, 0.83], 2);
```

Annotate each public function with [supported types](https://github.com/mmurakaru/nyayo/blob/main/packages/README.md#language-runtimes).
Each call starts a Python process and returns a promise.

```bash
node --import @nyayo/python/register main.ts
```
