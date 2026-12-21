export type PositionEncoding = "utf-8" | "utf-16";

export type InitializeRequest = {
  readonly positionEncodings: readonly PositionEncoding[];
};

export type TransformRequest = {
  readonly content: string;
  readonly fileName: string;
  readonly projectHandle: string;
};

export type CompilerDiagnostic = {
  readonly messageText: string;
  readonly code: number;
  readonly start: number;
  readonly length: number;
};
