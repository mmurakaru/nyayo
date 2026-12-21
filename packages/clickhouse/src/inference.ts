import { findNodes } from "@clickhouse/parser";

import type { Expression, Statement } from "@clickhouse/parser";

function scalar(type: string): string {
  if (/^(U?Int(8|16|32)|Float(32|64))$/.test(type)) return "number";

  if (/^U?Int(64|128|256)$/.test(type)) return "string";

  if (/^(String|UUID|IPv4|IPv6|Date|Date32|DateTime|DateTime64|Identifier)$/.test(type))
    return "string";

  if (/^DateTime64\(\d+\)$/.test(type)) return "string";

  if (type === "Bool") return "boolean";

  return "unknown";
}

function parameterType(type: string): string {
  const wrapper = /^(Nullable|Array)\((.+)\)$/.exec(type);

  if (!wrapper?.[2]) return scalar(type);

  const inner = parameterType(wrapper[2].trim());

  if (inner === "unknown") return inner;

  return wrapper[1] === "Array" ? `Array<${inner}>` : `${inner} | null`;
}

export function parameters(statements: Statement[]) {
  const declarations = new Map<string, string>();

  for (const { name, param_type } of findNodes(statements, "QueryParameter")) {
    const previous = declarations.get(name);

    if (previous && previous !== param_type)
      throw new Error(`Conflicting ClickHouse types for ${name}.`);

    declarations.set(name, param_type);
  }

  const fields = new Map<string, string>();

  for (const [name, type] of declarations) {
    const inferred = parameterType(type);

    if (inferred === "unknown") throw new Error(`Unsupported parameter type ${type} for ${name}.`);

    fields.set(name, inferred);
  }

  return fields;
}

function resultType(expression: Expression): string {
  if (expression.type === "QueryParameter") {
    return expression.param_type === "Identifier"
      ? "unknown"
      : parameterType(expression.param_type);
  }

  if (expression.type !== "Function") return "unknown";

  if (expression.name.toLowerCase() === "count") return "string";

  if (!expression.name.startsWith("to")) return "unknown";

  const type = scalar(expression.name.slice(2));
  const input = expression.arguments?.[0];

  if (type === "unknown" || !input) return "unknown";

  if (input.type === "Literal" && input.value_type !== "Null") return type;

  if (input.type === "Function" && input.name === "ifNull") {
    const fallback = input.arguments?.[1];

    if (fallback?.type === "Literal" && fallback.value_type !== "Null") return type;
  }

  return `${type} | null`;
}

export function columns(select: Expression[]) {
  const fields = new Map<string, string>();

  for (const expression of select) {
    const alias = "alias" in expression ? expression.alias : undefined;
    const field = expression.type === "Identifier" ? expression.name : undefined;
    const name = alias ?? field;

    if (!alias && field?.includes(".")) throw new Error("Use AS to name qualified columns.");

    if (!name) throw new Error("List each column explicitly and use AS for expressions.");

    if (fields.has(name)) throw new Error(`Duplicate result column: ${name}.`);

    fields.set(name, resultType(expression));
  }

  return fields;
}
