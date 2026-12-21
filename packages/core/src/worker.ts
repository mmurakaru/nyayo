import { runAsWorker } from "synckit";

import type { Mapper, Result } from "./mapper.types.ts";

export async function transform(moduleUrl: string, source: string, path: string): Promise<Result> {
  const { default: mapper }: { default: Mapper } = await import(moduleUrl);
  const { code, diagnostics } = await mapper.transform(source, path);

  return diagnostics ? { code, diagnostics } : { code };
}

runAsWorker(transform);
