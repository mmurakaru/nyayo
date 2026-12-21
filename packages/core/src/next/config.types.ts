export type BuildMetadata = {
  readonly projectDir: string;
  readonly distDir: string;
};

type WebpackConfiguration = {
  module: { rules: WebpackRule[] };
};

type WebpackRule = {
  test: RegExp;
  resourceQuery: RegExp;
  resourceFragment: RegExp;
  use: string;
};

type WebpackContext = {
  readonly dir: string;
  readonly dev: boolean;
  readonly isServer: boolean;
};

export type WebpackHook = {
  configure(configuration: WebpackConfiguration, context: WebpackContext): WebpackConfiguration;
}["configure"];

export type NextConfig = object & {
  typescript?: object & { ignoreBuildErrors?: boolean; tsconfigPath?: string };
  turbopack?: object & { rules?: object };
  webpack?: WebpackHook | null;
  compiler?: object & {
    runAfterProductionCompile?: (metadata: BuildMetadata) => Promise<void>;
  };
};

export type TurbopackRule = {
  loaders: string[];
  as: string;
  condition: { not: { query: RegExp } };
};

type DefaultNextConfig = {
  turbopack: {
    rules: Record<string, TurbopackRule>;
  };
  compiler: NonNullable<NextConfig["compiler"]>;
};

export type ConfiguredNext<Configuration extends NextConfig = DefaultNextConfig> = Omit<
  Configuration,
  "typescript" | "webpack"
> & {
  typescript: { ignoreBuildErrors: true; tsconfigPath?: string };
  webpack: WebpackHook;
};

export type NextPlugin = {
  (): ConfiguredNext;
  <Configuration extends NextConfig>(configuration: Configuration): ConfiguredNext<Configuration>;
};

export type NextManifest = {
  readonly bin: { readonly next: string };
};
