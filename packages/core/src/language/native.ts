import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { Scalar, Signature } from "./signature.types.ts";
import type { Compiler, NativeFunction, NativeLibrary, Value } from "./native.types.ts";

export type { Signature } from "./signature.types.ts";

const nativeTypes = { i32: "int32_t", u32: "uint32_t", f64: "double", bool: "bool" };

export function createBindings(compiler: Compiler) {
  return (source: string, functions: Signature[]) => {
    let library: NativeLibrary | undefined;

    function bind(index: number): NativeFunction {
      const signature = functions[index];

      if (!signature) throw new RangeError("Unknown function.");

      let call: NativeFunction | undefined;

      return (...args) => {
        validateArguments(signature, args);
        library ??= compileLibrary(compiler, source, functions);
        call ??= library.func(
          `nyayo_${index}`,
          nativeTypes[signature.result],
          signature.parameters.map((type) => nativeTypes[type]),
        );

        return call(...args);
      };
    }

    return bind;
  };
}

function compileLibrary(compiler: Compiler, source: string, functions: Signature[]): NativeLibrary {
  const directory = mkdtempSync(join(tmpdir(), "nyayo-"));
  const library = join(directory, "module" + (process.platform === "win32" ? ".dll" : ".so"));

  try {
    const wrappers = functions.map((signature, index) => {
      const parameters = signature.parameters.map((type, position) => `arg${position}: ${type}`);
      const names = signature.parameters.map((_, position) => `arg${position}`);

      return compiler.wrapper(signature, index, parameters.join(", "), names.join(", "));
    });

    writeFileSync(
      join(directory, `module.${compiler.extension}`),
      [source, ...wrappers].join("\n"),
    );
    compiler.compile(directory, library);

    return compiler.load(library);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

export function validateArguments(signature: Signature, args: Value[]): void {
  if (args.length !== signature.parameters.length) {
    throw new TypeError(`${signature.name} expects ${signature.parameters.length} arguments.`);
  }

  for (const [index, type] of signature.parameters.entries()) {
    const value = args[index];

    if (value === undefined || !matches(value, type)) {
      throw new TypeError(`${signature.name} argument ${index + 1} must be ${type}.`);
    }
  }
}

function isBoolean(value: Value): value is boolean {
  return typeof value === "boolean";
}

function matches(value: Value, type: Scalar): boolean {
  if (type === "bool") return isBoolean(value);

  if (isBoolean(value)) return false;

  if (type === "f64") return Number.isFinite(value);

  if (!Number.isInteger(value)) return false;

  return type === "i32"
    ? value >= -2147483648 && value <= 2147483647
    : value >= 0 && value <= 4294967295;
}
