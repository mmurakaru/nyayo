import { defineMapper, type Result } from "@nyayo/core";
import protobuf from "protobufjs";
import manifest from "../package.json" with { type: "json" };

export default defineMapper({
  name: "protobuf",
  extensions: manifest.typescript.contentMapper.extensions,
  transform(source): Result {
    try {
      const schema = protobuf.parse(source);

      if (schema.imports?.length || schema.weakImports?.length) {
        throw new TypeError("Use a standalone schema without imports.");
      }

      const root = schema.root.resolveAll();
      const scope = schema.package ? root.lookup(schema.package) : root;

      if (!(scope instanceof protobuf.Namespace))
        throw new TypeError("Expected a Protobuf namespace.");

      const messages = collectMessages(scope);

      if (!messages.length) throw new TypeError("Expected a message declaration.");

      const lines = [
        'import { bind, type Codec } from "@nyayo/protobuf/runtime";',
        `const load = bind(${JSON.stringify(JSON.stringify(root.toJSON()))});`,
      ];

      for (const [index, message] of messages.entries()) {
        const fields = message.fieldsArray.map((field) => property(field, messages));
        const name = `Message${index}`;

        lines.push(`type ${name} = { ${fields.join("; ")} };`);

        if (message.parent !== scope) continue;

        lines.push(`const ${name} = load(${JSON.stringify(message.fullName)}) as Codec<${name}>;`);
        lines.push(`export { ${name} as ${message.name} };`);
      }

      return { code: lines.join("\n") };
    } catch (error) {
      if (!(error instanceof Error)) throw error;

      const line = Number(/line (\d+)/.exec(error.message)?.[1] ?? 1);
      const start = source
        .split(/(?<=\n)/)
        .slice(0, line - 1)
        .join("").length;

      return { code: "export {};", diagnostics: [{ message: error.message, start, length: 1 }] };
    }
  },
});

function collectMessages(scope: protobuf.Namespace): protobuf.Type[] {
  const messages: protobuf.Type[] = [];

  for (const entry of scope.nestedArray) {
    if (entry instanceof protobuf.Type) messages.push(entry, ...collectMessages(entry));
  }

  return messages;
}

function property(field: protobuf.Field, messages: protobuf.Type[]): string {
  const name = JSON.stringify(field.name);
  const type = fieldType(field, messages);

  if (field.map) return `${name}: Record<string, ${type}>`;

  if (field.repeated) return `${name}: Array<${type}>`;

  if (field.partOf) return `${name}?: ${type}`;

  if (field.resolvedType instanceof protobuf.Type && !field.required)
    return `${name}: ${type} | null`;

  return `${name}: ${type}`;
}

function fieldType(field: protobuf.Field, messages: protobuf.Type[]): string {
  if (field.resolvedType instanceof protobuf.Type) {
    const index = messages.indexOf(field.resolvedType);

    if (index < 0) throw new TypeError(`Unknown message ${field.type}.`);

    return `Message${index}`;
  }

  if (field.resolvedType instanceof protobuf.Enum)
    return Object.values(field.resolvedType.values).join(" | ");

  if (field.type === "bool") return "boolean";

  if (field.type === "bytes") return "Uint8Array";

  if (field.type === "string" || field.type.endsWith("64")) return "string";

  return "number";
}
