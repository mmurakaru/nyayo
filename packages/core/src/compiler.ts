import * as nodeModule from "node:module";

import type { BunCompiler } from "./compiler.types.ts";

declare const Bun: BunCompiler | undefined;

const transpiler = typeof Bun === "undefined" ? undefined : new Bun.Transpiler({ loader: "ts" });

export function stripTypes(source: string): string {
  if (transpiler) return transpiler.transformSync(source);

  return nodeModule.stripTypeScriptTypes(source);
}
