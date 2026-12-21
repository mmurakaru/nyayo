import { createLanguageMapper } from "@nyayo/core/language";
import manifest from "../package.json" with { type: "json" };

import type { Mapper } from "@nyayo/core";
import type { Node } from "@nyayo/core/language";

const mapper: Mapper = await createLanguageMapper({
  name: "lua",
  extensions: manifest.typescript.contentMapper.extensions,
  grammar: new URL(import.meta.resolve("@lumis-sh/wasm-lua/tree-sitter-lua.wasm")),
  generate(root, source) {
    const lines = [`export const source = ${JSON.stringify(source)};`];
    const functions = exportedFunctions(root);

    if (functions.size === 0) return { code: lines.join("\n") };

    lines.push('import { bind, type LuaValue } from "@nyayo/lua/runtime";');
    lines.push("const load = bind(source);");

    for (const [name, declaration] of functions) {
      const parameters = declaration.childForFieldName("parameters")?.namedChildren ?? [];
      const args = parameters.map((parameter, index) =>
        parameter.type === "vararg_expression" ? "...rest: LuaValue[]" : `arg${index}: LuaValue`,
      );
      const local = `function${lines.length}`;

      lines.push(`const ${local} = load("${name}") as (${args.join(", ")}) => Promise<LuaValue>;`);
      lines.push(`export { ${local} as ${name} };`);
    }

    return { code: lines.join("\n") };
  },
});

function exportedFunctions(root: Node): Map<string, Node> {
  const declarations = new Map<string, Node>();
  const exported = new Map<string, Node>();

  for (const node of root.namedChildren) {
    if (node.type !== "function_declaration") continue;

    const name = node.childForFieldName("name");

    if (name?.type !== "identifier") continue;

    declarations.set(name.text, node);

    if (node.firstChild?.type !== "local") exported.set(name.text, node);
  }

  const returned = root.namedChildren.find((node) => node.type === "return_statement");
  const table = returned?.firstNamedChild?.firstNamedChild;

  if (table?.type === "table_constructor") {
    for (const field of table.namedChildren) {
      const key = field.childForFieldName("name");
      const value = field.childForFieldName("value");

      if (key?.type !== "identifier" || !value) continue;

      const declaration =
        value.type === "function_definition" ? value : declarations.get(value.text);

      if (declaration) exported.set(key.text, declaration);
    }
  }

  exported.delete("source");

  return exported;
}

export default mapper;
