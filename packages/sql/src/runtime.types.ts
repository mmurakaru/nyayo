export type Value = string | number | boolean;

export type Client = {
  unsafe<Rows extends object[]>(statement: string, values: Value[]): PromiseLike<Rows>;
};

export type ArgumentsFor<Parameters> = keyof Parameters extends never
  ? []
  : [parameters: Parameters];
