import { createSyncFn } from "synckit";

import type { transform } from "./worker.ts";
import type { SynchronousTransform } from "./run.types.ts";

export function createWorkerTransform(moduleUrl: URL): SynchronousTransform {
  const entry = new URL(
    import.meta.url.endsWith(".ts") ? "./worker.ts" : "./worker.js",
    import.meta.url,
  );

  const execute = createSyncFn<typeof transform>(entry, { execArgv: [], timeout: 120_000 });

  return (source, path) => execute(moduleUrl.href, source, path);
}
