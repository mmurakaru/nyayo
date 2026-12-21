import { defineMapper, type Result } from "@nyayo/core";
import { CsvError, parse } from "csv-parse/sync";
import manifest from "../package.json" with { type: "json" };

export default defineMapper({
  name: "csv",
  extensions: manifest.typescript.contentMapper.extensions,
  transform(source): Result {
    try {
      const [headers, ...rows] = parse(source, { bom: true, skip_empty_lines: true });

      if (!headers || headers.some((header) => !header.trim())) {
        return failure("Expected a non-empty name for every CSV column.");
      }

      if (new Set(headers).size !== headers.length) {
        return failure("Expected unique CSV column names.");
      }

      const columns = headers.map((header) => JSON.stringify(header)).join(" | ");
      const records = rows.map((row) =>
        Object.fromEntries(headers.map((header, index) => [header, row[index]])),
      );
      const data = JSON.stringify(JSON.stringify(records));

      return {
        code: `const rows: readonly Readonly<Record<${columns}, string>>[] = JSON.parse(${data});\nexport default rows;`,
      };
    } catch (error) {
      if (!(error instanceof CsvError)) throw error;

      const start = source
        .split(/(?<=\n)/)
        .slice(0, Number(error["lines"] ?? 1) - 1)
        .join("").length;

      return failure(error.message, start);
    }
  },
});

function failure(message: string, start = 0): Result {
  return { code: "export {};", diagnostics: [{ message, start, length: 1 }] };
}
