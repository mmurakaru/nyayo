import { defineMapper, type Result } from "@nyayo/core";
import { parseYaml, YAMLParseError } from "@nyayo/yaml/parse";
import manifest from "../package.json" with { type: "json" };

export default defineMapper({
  name: "markdown",
  extensions: manifest.typescript.contentMapper.extensions,
  transform(source): Result {
    const opening = /^\uFEFF?---[ \t]*\r?\n/.exec(source);

    if (!opening) return markdownModule("{}", source);

    const start = opening[0].length;
    const remainder = source.slice(start);
    const closing = /^(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/m.exec(remainder);

    if (!closing) return failure("Missing closing frontmatter delimiter.", 0);

    try {
      const metadata = parseYaml(remainder.slice(0, closing.index));

      if (metadata !== "null" && !metadata.startsWith("{")) {
        return failure("Expected a YAML mapping in frontmatter.", start);
      }

      return markdownModule(
        metadata === "null" ? "{}" : metadata,
        remainder.slice(closing.index + closing[0].length),
      );
    } catch (error) {
      if (!(error instanceof YAMLParseError)) throw error;

      return failure(error.message, start + error.pos[0]);
    }
  },
});

function failure(message: string, start: number): Result {
  return { code: "export {};", diagnostics: [{ message, start, length: 1 }] };
}

function markdownModule(metadata: string, body: string): Result {
  return {
    code: `export const frontmatter = ${metadata} as const;\nexport default ${JSON.stringify(body)};`,
  };
}
