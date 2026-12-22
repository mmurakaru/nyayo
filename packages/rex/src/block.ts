import type { Node } from "@nyayo/core/language";

export type BlockArgument = {
  name: string;
  type: string;
  optional: boolean;
};

export type BlockMethod = {
  name: string;
  description?: string;
  args: BlockArgument[];
};

export type BlockDefinition = {
  name: string;
  title: string;
  methods: BlockMethod[];
  events: string[];
  keys: string[];
};

export function readBlock(root: Node): BlockDefinition | undefined {
  const declared = blockType(root);

  if (!declared) return;

  const methods: BlockMethod[] = [];
  const events: string[] = [];
  const keys: string[] = [];

  for (const node of root.namedChildren) {
    const key = keyMethod(node);

    if (key) keys.push(key);

    if (node.type !== "assignment_statement") continue;

    const target = node.namedChildren[0]?.namedChildren[0];
    const value = node.namedChildren[1]?.namedChildren[0];

    if (!target || !value) continue;

    const method = methodAssignment(target, value);

    if (method) methods.push(method);

    const event = eventAssignment(target);

    if (event) events.push(event);

    if (isKeysAssignment(target) && value.type === "table_constructor") {
      for (const field of value.namedChildren) {
        const name = field.childForFieldName("name")?.text;

        if (name) keys.push(name);
      }
    }
  }

  return { ...declared, methods, events, keys };
}

function blockType(root: Node): { name: string; title: string } | undefined {
  for (const node of root.descendantsOfType("function_call")) {
    const callee = node.namedChildren[0];

    if (callee?.type !== "dot_index_expression") continue;

    if (callee.namedChildren[0]?.text !== "rex" || callee.namedChildren[1]?.text !== "block_type")
      continue;

    const table = node.namedChildren[1]?.namedChildren[0];

    if (table?.type !== "table_constructor") continue;

    const fields = tableFields(table);
    const name = fields.get("name");
    const title = fields.get("title");

    if (name && title) return { name, title };
  }

  return;
}

function methodAssignment(target: Node, value: Node): BlockMethod | undefined {
  if (target.type !== "dot_index_expression" || value.type !== "table_constructor") return;

  const owner = target.namedChildren[0];
  const name = target.namedChildren[1]?.text;

  if (owner?.type !== "dot_index_expression" || owner.namedChildren[1]?.text !== "methods" || !name)
    return;

  const fields = tableFields(value);
  const description = fields.get("description");
  const argsNode = value.namedChildren.find(
    (field) => field.childForFieldName("name")?.text === "args",
  )?.namedChildren[1];
  const args =
    argsNode?.type === "table_constructor"
      ? [...tableFields(argsNode)].map(([argument, spec]) => argumentType(argument, spec))
      : [];

  return description ? { name, description, args } : { name, args };
}

function eventAssignment(target: Node): string | undefined {
  if (target.type !== "bracket_index_expression") return;

  const owner = target.namedChildren[0];

  if (owner?.type !== "dot_index_expression" || owner.namedChildren[1]?.text !== "on") return;

  return stringContent(target.namedChildren[1]);
}

function isKeysAssignment(target: Node): boolean {
  return target.type === "dot_index_expression" && target.namedChildren[1]?.text === "keys";
}

function keyMethod(node: Node): string | undefined {
  if (node.type !== "function_declaration") return;

  const name = node.childForFieldName("name");

  if (name?.type !== "method_index_expression") return;

  const owner = name.namedChildren[0];

  if (owner?.type !== "dot_index_expression" || owner.namedChildren[1]?.text !== "keys") return;

  return name.namedChildren[1]?.text;
}

function tableFields(table: Node): Map<string, string> {
  const fields = new Map<string, string>();

  for (const field of table.namedChildren) {
    const name = field.childForFieldName("name")?.text;
    const value = stringContent(field.namedChildren[1]);

    if (name && value !== undefined) fields.set(name, value);
  }

  return fields;
}

function argumentType(name: string, spec: string): BlockArgument {
  const optional = spec.endsWith("?");

  return { name, type: optional ? spec.slice(0, -1) : spec, optional };
}

function stringContent(node: Node | undefined): string | undefined {
  if (node?.type !== "string") return;

  return node.namedChildren.find((child) => child.type === "string_content")?.text;
}
