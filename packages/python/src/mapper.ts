import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { defineMapper, type Result } from "@nyayo/core";
import manifest from "../package.json" with { type: "json" };
import type { Signature, InspectionFailure } from "./mapper.types.ts";

const inspector = fileURLToPath(new URL("../python/signatures.py", import.meta.url));

export default defineMapper({
  name: "python",
  extensions: manifest.typescript.contentMapper.extensions,
  transform(source): Result {
    const output = execFileSync("python3", ["-I", "-S", "-X", "utf8", inspector], {
      input: source,
      encoding: "utf8",
    });
    const signatures: Signature[] | InspectionFailure = JSON.parse(output);

    if (!Array.isArray(signatures)) {
      const start = source
        .split(/(?<=\n)/)
        .slice(0, signatures.line - 1)
        .join("").length;

      return {
        code: "export {};",
        diagnostics: [{ message: signatures.message, start, length: 1 }],
      };
    }

    const lines = [
      'import { bind } from "@nyayo/python/runtime";',
      `const load = bind(${JSON.stringify(source)});`,
    ];

    for (const [index, signature] of signatures.entries()) {
      const parameters = signature.parameters.map((type, position) => {
        const optional = position >= signature.required ? "?" : "";

        return `arg${position}${optional}: ${type}`;
      });
      const name = JSON.stringify(signature.name);
      const declaration = `(${parameters.join(", ")}) => Promise<${signature.result}>`;

      lines.push(`const call${index} = load(${name}) as ${declaration};`);
      lines.push(`export { call${index} as ${name} };`);
    }

    return { code: lines.join("\n") };
  },
});
