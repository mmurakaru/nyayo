import { createLanguageMapper } from "@nyayo/core/language";
import lua from "@nyayo/lua/mapper";
import manifest from "../package.json" with { type: "json" };
import { readBlock } from "./block.ts";

import type { Mapper, Result } from "@nyayo/core";
import type { BlockArgument, BlockDefinition } from "./block.ts";

const mapper: Mapper = await createLanguageMapper({
  name: "rex",
  extensions: manifest.typescript.contentMapper.extensions,
  grammar: new URL(import.meta.resolve("@lumis-sh/wasm-lua/tree-sitter-lua.wasm")),
  generate(root, source) {
    const mapped = lua.transform(source, "");

    if (isPromise(mapped)) throw new TypeError("Lua mapping must finish before Rex mapping.");

    if (mapped.diagnostics?.length) return mapped;

    const block = readBlock(root);

    if (!block) return mapped;

    return { code: `${mapped.code}\n${blockExports(block)}` };
  },
});

function blockExports(block: BlockDefinition): string {
  const methods = block.methods
    .map((method) => {
      const args = argumentType(method.args);
      const description = method.description
        ? `description: ${JSON.stringify(method.description)}, `
        : "";

      return `${JSON.stringify(method.name)}: { ${description}args: {} as ${args} }`;
    })
    .join(", ");
  const events = block.events.map((event) => JSON.stringify(event)).join(", ");
  const keys = block.keys.map((key) => JSON.stringify(key)).join(", ");
  const needsValue = block.methods.some((method) =>
    method.args.some((argument) => {
      const type = scriptType(argument.type);

      return type === "ScriptValue" || type === "ScriptValue[]";
    }),
  );
  const valueImport = needsValue ? 'import type { ScriptValue } from "@nyayo/rex";\n' : "";

  return `${valueImport}export const name = ${JSON.stringify(block.name)} as const;
export const title = ${JSON.stringify(block.title)} as const;
export const methods = { ${methods} };
export const events = [${events}] as const;
export const keys = [${keys}] as const;
const plugin = { name, title, methods };
export default plugin;`;
}

function argumentType(args: BlockArgument[]): string {
  if (args.length === 0) return "{ [key: string]: never }";

  const fields = args.map((argument) => {
    const optional = argument.optional ? "?" : "";

    return `${JSON.stringify(argument.name)}${optional}: ${scriptType(argument.type)}`;
  });

  return `{ ${fields.join("; ")} }`;
}

function scriptType(type: string): string {
  switch (type) {
    case "string":
      return "string";
    case "number":
    case "integer":
      return "number";
    case "boolean":
      return "boolean";
    case "array":
      return "ScriptValue[]";
    default:
      return "ScriptValue";
  }
}

function isPromise(value: Result | Promise<Result>): value is Promise<Result> {
  return "then" in value;
}

export default mapper;
