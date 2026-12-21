export type Build = {
  onLoad(
    options: { filter: RegExp; namespace: "file" },
    handler: (request: LoadRequest) => Promise<LoadResult | undefined>,
  ): void;
};

type LoadRequest = {
  readonly path: string;
  readonly suffix?: string;
};

type LoadResult = {
  contents: string;
  loader: "js";
  resolveDir: string;
};

export type EsbuildPlugin = {
  name: string;
  setup(build: Build): void;
};
