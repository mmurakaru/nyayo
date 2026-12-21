import type { ArgumentsFor, Client, Value } from "./runtime.types.ts";

export function query<Parameters extends Record<string, Value>, Row extends object>(
  statement: string,
  names: (keyof Parameters)[],
) {
  async function all(client: Client, ...args: ArgumentsFor<Parameters>): Promise<Row[]> {
    const [parameters] = args;
    const values = names.map((name) => {
      const value = parameters?.[name];

      if (!isValue(value)) {
        throw new TypeError(`Expected a scalar value for ${String(name)}.`);
      }

      return value;
    });

    return client.unsafe<Row[]>(statement, values);
  }

  async function run(client: Client, ...args: ArgumentsFor<Parameters>): Promise<Row | null> {
    const rows = await all(client, ...args);

    return rows[0] ?? null;
  }

  return { run, all };
}

function isValue(value: unknown): value is Value {
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean";
}
