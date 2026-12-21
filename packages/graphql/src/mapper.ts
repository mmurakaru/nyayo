import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { defineMapper, type Result } from "@nyayo/core";
import { plugin } from "@graphql-codegen/typescript-operations";
import { buildSchema, GraphQLError, Kind, parse, validate } from "graphql";
import manifest from "../package.json" with { type: "json" };

export default defineMapper({
  name: "graphql",
  extensions: manifest.typescript.contentMapper.extensions,
  async transform(source, path): Promise<Result> {
    const schemaPath = join(dirname(path), "schema.graphql");

    if (path === schemaPath) return { code: `export default ${JSON.stringify(source)};` };

    const schema = buildSchema(readFileSync(schemaPath, "utf8"));

    try {
      const document = parse(source);
      const operations = document.definitions.filter(
        (definition) => definition.kind === Kind.OPERATION_DEFINITION,
      );
      const name = operations[0]?.name?.value;

      if (operations.length !== 1 || !name)
        return failure([new GraphQLError("Expected one named GraphQL operation.")]);

      const problems = validate(schema, document);

      if (problems.length) return failure(problems);

      const generated = await plugin(schema, [{ document, location: path }], {
        namingConvention: "keep",
        omitOperationSuffix: true,
        typesPrefix: "Operation_",
        defaultScalarType: "unknown",
        enumType: "string-literal",
      });
      const types = generated.content;
      const data = JSON.stringify(parse(source, { noLocation: true }));
      const code = [
        'import type { TypedDocumentNode } from "@nyayo/graphql";',
        types,
        `const document = ${data} as TypedDocumentNode<Operation_${name}, Operation_${name}Variables>;`,
        "export default document;",
      ].join("\n");

      return { code };
    } catch (error) {
      if (!(error instanceof GraphQLError)) throw error;

      return failure([error]);
    }
  },
});

function failure(errors: readonly GraphQLError[]): Result {
  return {
    code: "export {};",
    diagnostics: errors.map((error) => ({
      message: error.message,
      start: error.positions?.[0] ?? 0,
      length: 1,
    })),
  };
}
