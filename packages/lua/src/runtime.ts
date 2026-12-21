import type { LuaFunction, LuaValue } from "./runtime.types.ts";

export type { LuaValue } from "./runtime.types.ts";

export function bind(source: string) {
  let initialize: ReturnType<typeof loadScript> | undefined;

  return (name: string) =>
    async (...args: LuaValue[]): Promise<LuaValue> => {
      initialize ??= loadScript(source);

      const lookup = await initialize;
      const call = lookup(name);

      const result = call(...args);

      if (!isScalar(result))
        throw new TypeError(`Lua function ${name} must return a scalar value.`);

      return result;
    };
}

async function loadScript(source: string) {
  const { LuaFactory } = await import("wasmoon");
  const engine = await new LuaFactory().createEngine();

  try {
    const exports = engine.doStringSync(source);

    return (name: string): LuaFunction => {
      const callable = exports?.[name] ?? engine.global.get(name);

      if (!isFunction(callable)) throw new TypeError(`Lua did not export ${name}.`);

      return callable;
    };
  } catch (error) {
    engine.global.close();

    throw error;
  }
}

function isFunction(value: unknown): value is LuaFunction {
  return typeof value === "function";
}

function isScalar(value: unknown): value is LuaValue {
  return (
    value == null ||
    typeof value === "number" ||
    typeof value === "string" ||
    typeof value === "boolean"
  );
}
