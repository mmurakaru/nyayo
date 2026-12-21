import type { Mapper } from "@nyayo/core";
import { createLanguageMapper, generateModule, scalar } from "@nyayo/core/language";
import manifest from "../package.json" with { type: "json" };

import type { Node, Signature } from "@nyayo/core/language";

const mapper: Mapper = await createLanguageMapper({
  name: "rust",
  extensions: manifest.typescript.contentMapper.extensions,
  grammar: new URL(import.meta.resolve("@lumis-sh/wasm-rust/tree-sitter-rust.wasm")),
  generate(root, source) {
    const functions = root.namedChildren.filter(isPublicFunction).map(signature);

    return generateModule(manifest.name, source, functions);
  },
});

function isPublicFunction(node: Node): boolean {
  return node.type === "function_item" && node.firstNamedChild?.text === "pub";
}

function signature(node: Node): Signature {
  const name = node.childForFieldName("name")?.text;
  const parameters = node.childForFieldName("parameters");

  if (!name || !parameters || node.childForFieldName("type_parameters")) {
    throw new TypeError("Expected a non-generic Rust function.");
  }

  return {
    name,
    parameters: parameters.namedChildren
      .filter((child) => child.type === "parameter")
      .map((parameter) => scalar(parameter.childForFieldName("type")?.text)),
    result: scalar(node.childForFieldName("return_type")?.text),
  };
}

export default mapper;
