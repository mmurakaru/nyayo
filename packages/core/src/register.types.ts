export type BunRuntime = {
  plugin(options: { name: string; setup(build: BunBuild): void }): void;
};

type BunBuild = {
  onLoad(
    options: { filter: RegExp; namespace: "file" },
    handler: (request: { path: string }) => { contents: string; loader: "js" },
  ): void;
};
