import { stat } from "node:fs/promises";
import { dirname, isAbsolute, resolve } from "node:path";

import type { Runtime } from "./run.types.ts";
import type { VitePlugin } from "./vite.types.ts";

export type { VitePlugin } from "./vite.types.ts";

const cloudflareModules = /\.(?:txt|html|sql|bin|wasm)$/;

export function createVitePlugin(runtime: Runtime): VitePlugin {
  const plugin: VitePlugin = {
    name: runtime.mapper.name,
    enforce: "pre",
    load: {
      filter: { id: runtime.filter },
      async handler(path) {
        if (!isAbsolute(path) || !runtime.claims(path)) return null;

        const code = await runtime.load(path);

        return { code, moduleType: "js", map: null };
      },
    },
  };

  if (runtime.mapper.extensions.some((extension) => cloudflareModules.test(extension))) {
    plugin.resolveId = {
      order: "pre",
      filter: { id: cloudflareModules },
      async handler(source, importer) {
        if (!importer || !cloudflareModules.test(source) || !runtime.claims(source)) return null;

        return resolveRelativeFile(source, importer);
      },
    };
  }

  return plugin;
}

async function resolveRelativeFile(source: string, importer: string): Promise<string | null> {
  if (!source.startsWith("./") && !source.startsWith("../")) return null;

  const [parent] = importer.split(/[?#]/, 1);

  if (!parent || !isAbsolute(parent)) return null;

  const path = resolve(dirname(parent), source);

  try {
    const file = await stat(path);

    return file.isFile() ? path : null;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return null;

    throw error;
  }
}
