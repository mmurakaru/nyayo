import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { isAsyncFunction } from "node:util/types";
import { stripTypes } from "./compiler.ts";
import { createWorkerTransform } from "./worker-client.ts";

import type { Mapper, Result } from "./mapper.types.ts";
import type { Runtime, SynchronousTransform } from "./run.types.ts";

export { stripTypes as javascript } from "./compiler.ts";
export type { Runtime } from "./run.types.ts";

export function createRuntime(mapper: Mapper, mapperUrl: URL): Runtime {
  const filter = extensionFilter(mapper.extensions);
  let transformSync: SynchronousTransform | undefined;

  function claims(path: string): boolean {
    if (path.includes("?") || path.includes("#")) return false;

    return filter.test(path);
  }

  async function load(path: string, source?: string): Promise<string> {
    const content = source ?? (await readFile(path, "utf8"));
    const result = await mapper.transform(content, path);

    return compile(mapper.name, path, content, result);
  }

  function loadSync(path: string, source = readFileSync(path, "utf8")): string {
    transformSync ??= createSynchronousTransform(mapper, mapperUrl);
    const result = transformSync(source, path);

    return compile(mapper.name, path, source, result);
  }

  return { mapper, filter, claims, load, loadSync };
}

function extensionFilter(extensions: readonly string[]): RegExp {
  const alternatives = extensions.map((extension) =>
    extension.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  );

  return new RegExp(`(?:${alternatives.join("|")})$`);
}

function createSynchronousTransform(mapper: Mapper, mapperUrl: URL): SynchronousTransform {
  if (isAsyncFunction(mapper.transform)) {
    return createWorkerTransform(mapperUrl);
  }

  return (source: string, path: string): Result => {
    const result = mapper.transform(source, path);

    if ("then" in result) {
      void result.catch(() => undefined);

      throw new TypeError(
        `${mapper.name}: a transform that returns a promise must be declared async.`,
      );
    }

    return result;
  };
}

function compile(name: string, path: string, content: string, result: Result): string {
  if (!result.diagnostics?.length) return stripTypes(result.code);

  const messages = result.diagnostics.map(({ start, message }) => {
    const prefix = content.slice(0, Math.max(0, start));
    const line = prefix.split("\n").length;
    const column = prefix.length - prefix.lastIndexOf("\n");

    return `${name}: ${path}:${line}:${column}: ${message}`;
  });

  throw new Error(messages.join("\n"));
}
