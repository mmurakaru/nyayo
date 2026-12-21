export type VitePlugin = {
  name: string;
  enforce: "pre";
  resolveId?: {
    order: "pre";
    filter: { id: RegExp };
    handler(source: string, importer?: string): Promise<string | null>;
  };
  load: {
    filter: { id: RegExp };
    handler(path: string): Promise<LoadedModule | null>;
  };
};

type LoadedModule = {
  code: string;
  moduleType: "js";
  map: null;
};
