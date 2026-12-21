import { defineMapper, type Result } from "@nyayo/core";
import { loadModule } from "libpg-query";
import manifest from "../package.json" with { type: "json" };
import { resultColumns } from "./columns.ts";
import { bindParameters } from "./parameters.ts";

await loadModule();

export default defineMapper({
  name: "sql",
  extensions: manifest.typescript.contentMapper.extensions,
  transform(source): Result {
    try {
      const { statement, parameters } = bindParameters(source);
      const columns = resultColumns(statement);
      const names = JSON.stringify([...parameters.keys()]);

      return {
        code: `import { query } from "@nyayo/sql/runtime";
export default query<${record(parameters)}, ${record(columns)}>(${JSON.stringify(statement)}, ${names});`,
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
