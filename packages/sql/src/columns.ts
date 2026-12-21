import { parseSync } from "libpg-query";
import { scalar } from "./parameters.ts";

import type { Node } from "libpg-query";

function identifier(node?: Node) {
  return node && "String" in node ? node.String.sval : undefined;
}

function nonNullable(node?: Node): boolean {
  if (!node) return false;

  if ("A_Const" in node) return !node.A_Const.isnull;

  if ("CoalesceExpr" in node) return node.CoalesceExpr.args?.some(nonNullable) ?? false;

  if ("FuncCall" in node) return identifier(node.FuncCall.funcname?.at(-1)) === "count";

  return false;
}

function columnType(value: Node) {
  if (!("TypeCast" in value)) return "unknown";

  const { arg, typeName } = value.TypeCast;

  if (typeName?.arrayBounds) return "unknown";

  const type = scalar(identifier(typeName?.names?.at(-1)));

  return type === "unknown" || nonNullable(arg) ? type : `${type} | null`;
}

export function resultColumns(statement: string) {
  const { stmts } = parseSync(statement);
  const root = stmts?.[0]?.stmt;

  if (stmts?.length !== 1 || !root || !("SelectStmt" in root) || root.SelectStmt.intoClause) {
    throw new Error("Expected one SELECT statement.");
  }

  const targets = root.SelectStmt.targetList;

  if (!targets?.length) throw new Error("List the result columns explicitly.");

  const columns = new Map<string, string>();

  for (const target of targets) {
    if (!("ResTarget" in target) || !target.ResTarget.val) throw new Error("Invalid column.");

    const { name, val } = target.ResTarget;
    const field = "ColumnRef" in val ? identifier(val.ColumnRef.fields?.at(-1)) : undefined;
    const column = name ?? field;

    if (!column) throw new Error("Name each expression with AS and list columns explicitly.");

    if (columns.has(column)) throw new Error(`Duplicate result column: ${column}.`);

    columns.set(column, columnType(val));
  }

  return columns;
}
