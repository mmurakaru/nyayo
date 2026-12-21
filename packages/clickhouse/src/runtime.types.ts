export type Parameter = string | number | boolean | null | Parameter[];

export type Client = {
  query(options: {
    query: string;
    query_params: Record<string, Parameter>;
    format: "JSONEachRow";
    clickhouse_settings: { output_format_json_quote_64bit_integers: 1 };
  }): Promise<{ json<Row>(): Promise<Row[]> }>;
};

export type ArgumentsFor<Parameters> = keyof Parameters extends never
  ? []
  : [parameters: Parameters];
