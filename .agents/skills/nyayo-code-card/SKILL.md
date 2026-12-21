---
name: nyayo-code-card
description: Create or refresh the Nyayo README banner and package code cards.
---

- Use Node.js 24+ at the repo root. Run `pnpm install --frozen-lockfile`.
- Edit `tools/code-card/examples.ts`. Use agent workflows such as tool calls and context budgeting. Show results with type hints and omit `console.log`. Put the source behind `main.ts` and show the last variable’s inferred type below it.
- Keep rounded windows, traffic lights, soft shadows and a visible type hint. Reserve the halftone trail for the root banner.
- Run `pnpm cards`. Check light and dark previews, README alt text and types. Run `pnpm check`.
