import { createLanguageMapper, generateModule } from "@nyayo/core/language";
import manifest from "../package.json" with { type: "json" };

import type { Mapper } from "@nyayo/core";
import type { Node, Scalar, Signature } from "@nyayo/core/language";

const mapper: Mapper = await createLanguageMapper({
  name: "go",
  extensions: manifest.typescript.contentMapper.extensions,
  grammar: new URL(import.meta.resolve("@lumis-sh/wasm-go/tree-sitter-go.wasm")),
  generate(root, source) {
    const clause = root.namedChildren.find((node) => node.type === "package_clause");

    if (!clause) throw new TypeError("Expected a Go package declaration.");

    const functions = root.namedChildren.filter((node) => node.type === "function_declaration");
    const exported: Signature[] = [];

    for (const node of functions) {
      const name = node.childForFieldName("name")?.text;

      if (!name || !/^[A-Z]/.test(name)) continue;

      exported.push(signature(node, name));
    }

    const program =
      source.slice(0, clause.startIndex) + "package main" + source.slice(clause.endIndex);

    return generateModule(manifest.name, program, exported);
  },
});

function signature(node: Node, name: string): Signature {
  const parameters = node.childForFieldName("parameters");

  if (!parameters || node.childForFieldName("type_parameters")) {
    throw new TypeError(`Expected a non-generic Go function for ${name}.`);
  }

  return {
    name,
    parameters: parameters.namedChildren
      .filter((parameter) => parameter.type !== "comment")
      .flatMap((parameter) => {
        if (parameter.type !== "parameter_declaration")
          throw new TypeError("Expected positional Go parameters.");

        const type = scalar(parameter.childForFieldName("type")?.text);
        const count = parameter.childrenForFieldName("name").length;

        return Array.from({ length: Math.max(1, count) }, () => type);
      }),
    result: scalar(node.childForFieldName("result")?.text),
  };
}

function scalar(name?: string): Scalar {
  switch (name) {
    case "int":
    case "int32":
      return "i32";
    case "uint32":
      return "u32";
    case "float64":
      return "f64";
    case "bool":
      return "bool";
    default:
      throw new TypeError("Expected int, int32, uint32, float64 or bool.");
  }
}

export default mapper;
