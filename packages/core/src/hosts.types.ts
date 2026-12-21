import type { EsbuildPlugin } from "./esbuild.types.ts";
import type { WebpackLoader } from "./loader.types.ts";
import type { NextPlugin } from "./next/config.types.ts";
import type { VitePlugin } from "./vite.types.ts";

export type MapperManifest = {
  readonly name: string;
  readonly typescript: {
    readonly contentMapper: { readonly extensions: readonly string[] };
  };
};

export type Hosts = {
  vite(): VitePlugin;
  esbuild(): EsbuildPlugin;
  loader: WebpackLoader;
  withNyayo: NextPlugin;
};
