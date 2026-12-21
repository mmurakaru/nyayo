import type { ArgumentsFor, Client, Parameter } from "./runtime.types.ts";

export function query<Parameters extends Record<string, Parameter>, Row extends object>(
  statement: string,
) {
  async function all(client: Client, ...args: ArgumentsFor<Parameters>): Promise<Row[]> {
    const result = await client.query({
      query: statement,
      query_params: args[0] ?? {},
      format: "JSONEachRow",
      clickhouse_settings: { output_format_json_quote_64bit_integers: 1 },
    });

    return result.json<Row>();
  }

  async function run(client: Client, ...args: ArgumentsFor<Parameters>): Promise<Row | null> {
    const rows = await all(client, ...args);

    return rows[0] ?? null;
  }

  return { run, all };
}
