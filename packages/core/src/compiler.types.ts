export type BunTranspiler = {
  transformSync(source: string): string;
};

export type BunCompiler = {
  Transpiler: new (options: { loader: "ts" }) => BunTranspiler;
};
