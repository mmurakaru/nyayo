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

## Use

Use Python 3.10 or later with `python3` on your path.
Annotate each public top-level function and its return value.
Use positional parameters, optional trailing defaults, and `int`, `float`, `bool`, `str`, `None`, lists, string-keyed dictionaries or unions.
Prefix private helpers with `_`.

Type checking reads the syntax tree.
Each call starts a fresh Python process and returns a promise.
Use standalone modules and keep `@nyayo/python` external in server bundles.
Only call Python code you trust.

Register the mapper in `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/python" }]
}
```

```bash
npx tsc --noEmit --runExternalCode
node --import @nyayo/python/register main.ts
```
