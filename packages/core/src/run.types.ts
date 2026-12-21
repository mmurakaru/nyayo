import type { Mapper, Result } from "./mapper.types.ts";

export type Runtime = {
  readonly mapper: Mapper;
  readonly filter: RegExp;
  claims(path: string): boolean;
  load(path: string, source?: string): Promise<string>;
  loadSync(path: string, source?: string): string;
};

export type SynchronousTransform = (source: string, path: string) => Result;
