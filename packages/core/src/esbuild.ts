import { dirname } from "node:path";

import type { EsbuildPlugin } from "./esbuild.types.ts";
import type { Runtime } from "./run.types.ts";

export type { Build, EsbuildPlugin } from "./esbuild.types.ts";

export function createEsbuildPlugin(runtime: Runtime): EsbuildPlugin {
  return {
    name: runtime.mapper.name,
    setup(build) {
      build.onLoad({ namespace: "file", filter: runtime.filter }, async ({ path, suffix }) => {
        if (suffix || !runtime.claims(path)) return undefined;

        const contents = await runtime.load(path);

        return { contents, loader: "js", resolveDir: dirname(path) };
      });
    },
  };
}
