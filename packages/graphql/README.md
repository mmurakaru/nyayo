@nyayo/graphql - import typed GraphQL operations.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="A typed GraphQL query reads the token count for an agent trace with urql." width="100%">
</picture>

## Install

```bash
npm install @nyayo/graphql @urql/core
```

Save [the trace schema](https://github.com/mmurakaru/nyayo/blob/main/packages/README.md#graphql) as `schema.graphql` beside `trace.graphql`.

## Use

Add the mapper to `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/graphql" }]
}
```

Set `GRAPHQL_URL` to your endpoint and query a trace in `main.ts`.

```ts
import { Client, fetchExchange } from "@urql/core";
import trace from "./trace.graphql";

const url = process.env.GRAPHQL_URL!;
const client = new Client({ url, exchanges: [fetchExchange] });
const { data } = await client.query(trace, { id: "run-42" });
const tokens = data?.trace?.tokens;
```

The default export is a `TypedDocumentNode`.
Use `VariablesOf<typeof trace>` and `ResultOf<typeof trace>` from `@nyayo/graphql` for its types.

```bash
node --import @nyayo/graphql/register main.ts
```
