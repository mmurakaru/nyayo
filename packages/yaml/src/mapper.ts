import { defineMapper, type Result } from "@nyayo/core";
import manifest from "../package.json" with { type: "json" };
import { parseYaml, YAMLParseError } from "./parse.ts";

export default defineMapper({
  name: "yaml",
  extensions: manifest.typescript.contentMapper.extensions,
  transform(source): Result {
    try {
      const value = parseYaml(source);

      return { code: `export default ${value}${value === "null" ? "" : " as const"};` };
    } catch (error) {
      if (!(error instanceof YAMLParseError)) throw error;

      const [start, end] = error.pos;

      return {
        code: "export {};",
        diagnostics: [{ message: error.message, start, length: end - start }],
      };
    }
  },
});
