import type { Runtime } from "./run.types.ts";
import type { WebpackLoader } from "./loader.types.ts";

export type { LoaderContext, WebpackLoader } from "./loader.types.ts";

export function createLoader(runtime: Runtime): WebpackLoader {
  return function loadModule(source) {
    return runtime.load(this.resourcePath, source);
  };
}
