import { execFileSync } from "node:child_process";
import { defineMapper, type Mapper } from "@nyayo/core";
import { generateModule, type Scalar, type Signature } from "@nyayo/core/language";
import manifest from "../package.json" with { type: "json" };
import { withProject } from "./project.ts";

const mapper: Mapper = defineMapper({
  name: "ocaml",
  extensions: manifest.typescript.contentMapper.extensions,
  transform(source) {
    const declarations = withProject(source, (directory) =>
      execFileSync("ocamlc", ["-i", "input.ml"], {
        cwd: directory,
        encoding: "utf8",
        stdio: "pipe",
      }),
    );
    const functions: Signature[] = [];

    for (const line of declarations.split("\n")) {
      const match = /^val ([a-z_][a-zA-Z0-9_]*) : (.+)$/.exec(line);

      if (!match?.[1] || !match[2]?.includes(" -> ")) continue;

      const types = match[2].split(" -> ").map(scalar);
      const result = types.pop();

      if (result) functions.push({ name: match[1], parameters: types, result });
    }

    return generateModule(manifest.name, source, functions);
  },
});

function scalar(name: string): Scalar {
  switch (name) {
    case "int":
      return "i32";
    case "float":
      return "f64";
    case "bool":
      return "bool";
    default:
      throw new TypeError(`Unsupported OCaml type: ${name}.`);
  }
}

export default mapper;
