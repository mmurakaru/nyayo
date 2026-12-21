@nyayo/graphql - import typed GraphQL operations.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/code-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/code-light.png">
  <img src="assets/code-light.png" alt="A typed GraphQL query reads the token count for an agent trace with urql." width="100%">
</picture>

## Install

```bash
npm install @nyayo/graphql
```

## Use

Put one named operation and its fragments in each file.
Save the schema as `schema.graphql` in the same directory.
For the example above, install `@urql/core` and set `GRAPHQL_URL` to your endpoint.
Use this schema for the trace query.

```graphql
type Query {
  trace(id: ID!): Trace
}

type Trace {
  tokens: Int!
}
```

The default export is a `TypedDocumentNode`.
Use `ResultOf` and `VariablesOf` from `@nyayo/graphql` to extract its types.
Rebuild after schema changes.

Register the mapper in `tsconfig.json`.

```json
{
  "contentMappers": [{ "package": "@nyayo/graphql" }]
}
```

```bash
npx tsc --noEmit --runExternalCode
node --import @nyayo/graphql/register main.ts
```
