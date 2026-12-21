export type LoaderContext = {
  readonly resourcePath: string;
};

export type WebpackLoader = (this: LoaderContext, source: string) => Promise<string>;
