import type { Signature } from "./signature.types.ts";

export type Value = number | boolean;
export type NativeFunction = (...args: Value[]) => Value;
export type NativeLibrary = {
  func(name: string, result: string, parameters: string[]): NativeFunction;
};

export type Compiler = {
  extension: string;
  wrapper(signature: Signature, index: number, parameters: string, argumentsList: string): string;
  compile(directory: string, library: string): void;
  load(path: string): NativeLibrary;
};
