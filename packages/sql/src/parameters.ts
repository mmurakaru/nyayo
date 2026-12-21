import { scanSync } from "libpg-query";

export function scalar(name: string | undefined) {
  switch (name) {
    case "int":
    case "int2":
    case "int4":
    case "integer":
    case "smallint":
    case "real":
    case "float4":
    case "float8":
      return "number";
    case "text":
    case "varchar":
    case "uuid":
      return "string";
    case "bool":
    case "boolean":
      return "boolean";
    default:
      return "unknown";
  }
}

export function bindParameters(source: string) {
  const { tokens } = scanSync(source);
  const bytes = Buffer.from(source);
  const parameters = new Map<string, string>();
  const positions = new Map<string, number>();
  const fragments: string[] = [];
  let offset = 0;

  for (const [index, token] of tokens.entries()) {
    if (token.tokenName === "PARAM") throw new Error("Use named parameters such as :runId::int.");

    if (token.text !== ":") continue;

    const name = tokens[index + 1];

    if (!name || token.end !== name.start || !/^[a-zA-Z_][a-zA-Z_0-9]*$/.test(name.text)) continue;

    const cast = tokens[index + 2];
    const type = scalar(tokens[index + 3]?.text.toLowerCase());

    if (cast?.text !== "::" || type === "unknown" || tokens[index + 4]?.text === "[") {
      throw new Error(`Expected a supported scalar cast after :${name.text}.`);
    }

    const previous = parameters.get(name.text);

    if (previous && previous !== type) throw new Error(`Conflicting casts for :${name.text}.`);

    parameters.set(name.text, type);
    const position = positions.get(name.text) ?? parameters.size;

    positions.set(name.text, position);

    fragments.push(bytes.toString("utf8", offset, token.start), `$${position}`);
    offset = name.end;
  }

  fragments.push(bytes.toString("utf8", offset));

  return { statement: fragments.join(""), parameters };
}
