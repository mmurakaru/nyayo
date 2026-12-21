import { parseDocument, YAMLParseError } from "yaml";

export { YAMLParseError };

export function parseYaml(source: string): string {
  const document = parseDocument(source, { stringKeys: true, prettyErrors: false });
  const problem = document.errors[0] ?? document.warnings[0];

  if (problem) throw problem;

  const value = document.toJS({ maxAliasCount: 100 });

  return JSON.stringify(value, (_, entry) => {
    if (Number.isNaN(entry) || entry === Infinity || entry === -Infinity) {
      throw new TypeError("Expected a finite YAML number.");
    }

    if (Number.isInteger(entry) && !Number.isSafeInteger(entry)) {
      throw new TypeError("Quote YAML integers outside the safe JavaScript range.");
    }

    return entry;
  }).replaceAll(/(?<!\\)"__proto__":/g, '["__proto__"]:');
}
