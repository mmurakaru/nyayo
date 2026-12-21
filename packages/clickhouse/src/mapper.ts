import { parse } from "@clickhouse/parser";
import { defineMapper, type Result } from "@nyayo/core";
import { columns, parameters } from "./inference.ts";
import manifest from "../package.json" with { type: "json" };

export default defineMapper({
  name: "clickhouse",
  extensions: manifest.typescript.contentMapper.extensions,
  transform(source): Result {
    try {
      const statements = parse(source);
      const statement = statements[0];

      if (statements.length !== 1 || statement?.type !== "SelectWithUnionQuery") {
        throw new Error("Expected one ClickHouse SELECT statement.");
      }

      if (statement.format || statement.out_file)
        throw new Error("The client controls the output format.");

      const select = statement.selects[0];

      if (statement.selects.length !== 1 || select?.type !== "SelectQuery") {
        throw new Error("Use a single SELECT without set operations.");
      }

      const inputs = record(parameters(statements));
      const row = record(columns(select.select));

      return {
        code: `import { query } from "@nyayo/clickhouse/runtime";
export default query<${inputs}, ${row}>(${JSON.stringify(source)});`,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      return { code: "export {};", diagnostics: [{ message, start: 0, length: source.length }] };
    }
  },
});

function record(fields: Map<string, string>) {
  const entries = [...fields].map(([name, type]) => `${JSON.stringify(name)}: ${type}`);

  return `{ ${entries.join("; ")} }`;
}
