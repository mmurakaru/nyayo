export type Diagnostic = {
  readonly start: number;
  readonly length: number;
  readonly message: string;
  readonly code?: number;
};

export type Result = {
  readonly code: string;
  readonly diagnostics?: readonly Diagnostic[];
};

export type Mapper = {
  readonly name: string;
  readonly extensions: readonly string[];
  transform(source: string, path: string): Result | Promise<Result>;
};
