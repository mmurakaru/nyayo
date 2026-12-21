import { execFileSync } from "node:child_process";
import { writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { validateArguments } from "@nyayo/core/native";
import { createProject } from "./project.ts";

import type { Signature } from "@nyayo/core/native";

const readers = {
  i32: "int_of_string",
  u32: "int_of_string",
  bool: "bool_of_string",
  f64: "float_of_string",
};
const formats = { i32: "%d", u32: "%d", bool: "%b", f64: "%.17g" };

export function bind(source: string, functions: Signature[]) {
  let executable: string | undefined;

  return (index: number) =>
    (...args: (number | boolean)[]) => {
      const signature = functions[index];

      if (!signature) throw new RangeError("Unknown OCaml function.");

      validateArguments(signature, args);
      executable ??= compile(source, functions);

      const output = execFileSync(executable, [String(index), ...args.map(String)], {
        encoding: "utf8",
      });
      const result = output.slice(output.lastIndexOf("\n") + 1);

      return signature.result === "bool" ? result === "true" : Number(result);
    };
}

function compile(source: string, functions: Signature[]): string {
  const directory = createProject(source);
  const cases = functions.map(dispatchCase);
  const program = ["let () = match Sys.argv.(1) with", ...cases, '| _ -> invalid_arg "function"'];

  process.once("exit", () => rmSync(directory, { recursive: true, force: true }));
  writeFileSync(join(directory, "main.ml"), program.join("\n"));
  execFileSync("ocamlc", ["input.ml", "main.ml", "-o", "main"], { cwd: directory });

  return join(directory, "main");
}

function dispatchCase(signature: Signature, index: number): string {
  const args = signature.parameters.map(
    (type, position) => `(${readers[type]} Sys.argv.(${position + 2}))`,
  );
  const call = `Input.${signature.name} ${args.join(" ")}`;

  return `| "${index}" -> Printf.printf "\\n${formats[signature.result]}" (${call})`;
}
