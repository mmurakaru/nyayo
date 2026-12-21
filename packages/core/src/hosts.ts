import { createEsbuildPlugin } from "./esbuild.ts";
import { createLoader } from "./loader.ts";
import { createNextPlugin } from "./next/config.ts";
import { createRuntime } from "./run.ts";
import { createVitePlugin } from "./vite.ts";

import type { Hosts, MapperManifest } from "./hosts.types.ts";
import type { Mapper } from "./mapper.types.ts";

export type { Hosts } from "./hosts.types.ts";

export function createHosts(manifest: MapperManifest, mapperUrl: URL): Hosts {
  const mapper: Mapper = {
    name: manifest.name,
    extensions: manifest.typescript.contentMapper.extensions,
    async transform(source, path) {
      const { default: implementation }: { default: Mapper } = await import(mapperUrl.href);

      return implementation.transform(source, path);
    },
  };
  const runtime = createRuntime(mapper, mapperUrl);

  return {
    vite: () => createVitePlugin(runtime),
    esbuild: () => createEsbuildPlugin(runtime),
    loader: createLoader(runtime),
    withNyayo: createNextPlugin(runtime, manifest.name),
  };
}
