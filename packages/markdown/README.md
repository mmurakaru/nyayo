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

Import the body as the default export and `frontmatter` as a named export.
Start the file with a YAML mapping between `---` lines.
Without frontmatter, the body contains the full file and `frontmatter` is an empty object.

Register the mapper in `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/markdown" }]
}
```

```bash
npx tsc --noEmit --runExternalCode
node --import @nyayo/markdown/register main.ts
```
