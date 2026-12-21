@nyayo/markdown - import Markdown and typed frontmatter.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="TypeScript infers the reviewer role from an agent prompt." width="100%">
</picture>

## Install

```bash
npm install @nyayo/markdown
```

## Use

Add the mapper to `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/markdown" }]
}
```

Import `review.md` in `main.ts`.

```ts
import prompt, { frontmatter } from "./review.md";

const request = { prompt, ...frontmatter };
const role = request.role;
```

Put YAML between `---` lines at the start of the file.
Without frontmatter, the default export contains the full file and `frontmatter` is empty.

```bash
node --import @nyayo/markdown/register main.ts
```
