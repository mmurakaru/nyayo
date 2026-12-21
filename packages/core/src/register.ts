import { fileURLToPath } from "node:url";

import type { BunRuntime } from "./register.types.ts";
import type { Runtime } from "./run.types.ts";

declare const Bun: BunRuntime | undefined;

export async function register(runtime: Runtime): Promise<void> {
  if (typeof Bun !== "undefined") {
    registerBun(Bun, runtime);

    return;
  }

  const { registerHooks } = await import("node:module");

  registerHooks({
    load(url, context, nextLoad) {
      if (!url.startsWith("file:") || !runtime.claims(url)) {
        return nextLoad(url, context);
      }

      const source = runtime.loadSync(fileURLToPath(url));

      return { shortCircuit: true, source, format: "module" };
    },
  });
}

function registerBun(bun: BunRuntime, runtime: Runtime): void {
  bun.plugin({
    name: runtime.mapper.name,
    setup(build) {
      build.onLoad({ namespace: "file", filter: runtime.filter }, ({ path }) => {
        const contents = runtime.loadSync(path);

        return { loader: "js", contents };
      });
    },
  });
}
