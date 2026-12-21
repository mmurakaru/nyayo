import { defineMapper, type Result } from "@nyayo/core";
import { parse, TomlError, type TomlTable, type TomlValue } from "smol-toml";
import manifest from "../package.json" with { type: "json" };

export default defineMapper({
  name: "toml",
  extensions: manifest.typescript.contentMapper.extensions,
  transform(source): Result {
    try {
      const table = parse(source, { integersAsBigInt: "asNeeded" });

      return { code: `export default ${literal(table)} as const;\n` };
    } catch (error) {
      if (!(error instanceof TomlError)) throw error;

      return parseFailure(source, error);
    }
  },
});

function parseFailure(source: string, error: TomlError): Result {
  let lineStart = 0;

  for (let line = 1; line < error.line; line++) {
    lineStart = source.indexOf("\n", lineStart) + 1;
  }

  const start = lineStart + error.column - 1;
  const [message = error.message] = error.message.split("\n", 1);

  return {
    code: "export {};\n",
    diagnostics: [{ message, start, length: start < source.length ? 1 : 0 }],
  };
}

function literal(value: TomlValue): string {
  if (isBigInteger(value)) return `${value}n`;

  if (isNumber(value)) return Object.is(value, -0) ? "-0" : String(value);

  if (Array.isArray(value)) return `[${value.map(literal).join(", ")}]`;

  if (!isTable(value)) return JSON.stringify(value);

  const fields = Object.entries(value).map(([key, entry]) => {
    const property = key === "__proto__" ? '["__proto__"]' : JSON.stringify(key);

    return `${property}: ${literal(entry)}`;
  });

  return `{ ${fields.join(", ")} }`;
}

function isNumber(value: TomlValue): value is number {
  return typeof value === "number";
}

function isBigInteger(value: TomlValue): value is bigint {
  return typeof value === "bigint";
}

function isTable(value: TomlValue): value is TomlTable {
  return typeof value === "object" && !Array.isArray(value) && !(value instanceof Date);
}
