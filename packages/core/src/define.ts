import type { Mapper } from "./mapper.types.ts";

export type { Diagnostic, Mapper, Result } from "./mapper.types.ts";

const nativeExtensions = ["ts", "tsx", "mts", "cts", "js", "jsx", "mjs", "cjs", "json"];
const reservedNames = new Set(["typescript", "tsc", "d.ts", "d.mts", "d.cts", ...nativeExtensions]);

export function defineMapper<const Definition extends Mapper>(mapper: Definition): Definition {
  if (!mapper.name.trim()) {
    throw new TypeError("A mapper needs a name.");
  }

  if (reservedNames.has(mapper.name.toLowerCase())) {
    throw new TypeError(`TypeScript reserves the diagnostic source ${mapper.name}.`);
  }

  if (mapper.extensions.length === 0) {
    throw new TypeError(`${mapper.name} needs at least one extension.`);
  }

  const registered = new Set<string>();

  for (const extension of mapper.extensions) {
    if (!/^\.[^/\\?#\s]+$/u.test(extension)) {
      throw new TypeError(`${mapper.name} has an invalid extension: ${extension}`);
    }

    const normalized = extension.toLowerCase();

    if (nativeExtensions.some((suffix) => normalized.endsWith(`.${suffix}`))) {
      throw new TypeError(`TypeScript already handles ${extension} files.`);
    }

    if (registered.has(normalized)) {
      throw new TypeError(`${mapper.name} registers ${extension} more than once.`);
    }

    registered.add(normalized);
  }

  return mapper;
}
