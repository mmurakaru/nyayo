import { Language, Parser } from "web-tree-sitter";
import { defineMapper } from "../define.ts";

import type { Mapper, Result } from "../mapper.types.ts";
import type { LanguageOptions } from "./index.types.ts";
import type { Scalar, Signature } from "./signature.types.ts";

export type { Node } from "web-tree-sitter";
export type { Scalar, Signature } from "./signature.types.ts";

let initialization: Promise<void> | undefined;

export async function createLanguageMapper(options: LanguageOptions): Promise<Mapper> {
  initialization ??= Parser.init();
  await initialization;

  const parser = new Parser();
  const grammar = await Language.load(options.grammar);

  parser.setLanguage(grammar);

  return defineMapper({
    name: options.name,
    extensions: options.extensions,
    transform(source) {
      const tree = parser.parse(source);

      if (!tree) throw new Error(`Could not parse ${options.name} source.`);

      try {
        const root = tree.rootNode;

        if (root.hasError) {
          const problem = root.descendantsOfType("ERROR")[0] ?? root;

          return {
            code: "export {};",
            diagnostics: [
              {
                message: `Invalid ${options.name} syntax.`,
                start: problem.startIndex,
                length: problem.endIndex - problem.startIndex,
              },
            ],
          };
        }

        return options.generate(root, source);
      } finally {
        tree.delete();
      }
    },
  });
}

export function scalar(name?: string): Scalar {
  switch (name) {
    case "i32":
    case "u32":
    case "f64":
    case "bool":
      return name;
    default:
      throw new TypeError(
        `Unsupported type ${name ?? "(missing)"}. Expected i32, u32, f64 or bool.`,
      );
  }
}

function javascriptType(type: Scalar): string {
  return type === "bool" ? "boolean" : "number";
}

export function generateModule(
  packageName: string,
  source: string,
  functions: Signature[],
): Result {
  if (!functions.length) return { code: "export {};" };

  const lines = [
    `import { bind } from "${packageName}/runtime";`,
    `const load = bind(${JSON.stringify(source)}, ${JSON.stringify(functions)});`,
  ];

  for (const [index, signature] of functions.entries()) {
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(signature.name))
      throw new TypeError("Expected a simple function name.");

    const parameters = signature.parameters.map(
      (type, position) => `arg${position}: ${javascriptType(type)}`,
    );
    const declaration = `(${parameters.join(", ")}) => ${javascriptType(signature.result)}`;

    lines.push(`const call${index} = load(${index}) as ${declaration};`);
    lines.push(`export { call${index} as ${signature.name} };`);
  }

  return { code: lines.join("\n") };
}
