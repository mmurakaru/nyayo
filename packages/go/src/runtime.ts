import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { validateArguments, type Signature } from "@nyayo/core/native";

export function bind(source: string, functions: Signature[]) {
  let executable: string | undefined;

  return (index: number) =>
    (...args: (number | boolean)[]): number | boolean => {
      const signature = functions[index];

      if (!signature) throw new RangeError("Unknown Go function.");

      validateArguments(signature, args);
      executable ??= compile(source, functions);

      const output = execFileSync(executable, [String(index), ...args.map(String)], {
        encoding: "utf8",
      });
      const result = output.slice(output.lastIndexOf("\n") + 1);

      if (signature.result === "bool") return result === "true";

      const number = Number(result);

      if (!result || !Number.isFinite(number)) throw new RangeError("Expected a finite Go result.");

      return number;
    };
}

function compile(source: string, functions: Signature[]): string {
  const directory = mkdtempSync(join(tmpdir(), "nyayo-go-"));
  const executable = join(directory, process.platform === "win32" ? "module.exe" : "module");

  const cleanup = () => rmSync(directory, { recursive: true, force: true });

  try {
    writeFileSync(join(directory, "input.go"), source);
    writeFileSync(join(directory, "runner.go"), runner(functions));
    execFileSync("go", ["build", "-trimpath", "-o", executable, "input.go", "runner.go"], {
      cwd: directory,
      env: { ...process.env, GOWORK: "off", GOPROXY: "off", CGO_ENABLED: "0" },
    });
    process.once("exit", cleanup);

    return executable;
  } catch (error) {
    cleanup();
    throw error;
  }
}

function runner(functions: Signature[]): string {
  const names = functions.map((signature) => signature.name).join(", ");

  return `package main

import (
    "fmt"
    "os"
    "reflect"
    "strconv"
)

func main() {
    functions := []any{${names}}
    index, err := strconv.Atoi(os.Args[1])
    if err != nil {
        panic(err)
    }
    function := reflect.ValueOf(functions[index])
    arguments := make([]reflect.Value, function.Type().NumIn())
    for i := range arguments {
        value := reflect.New(function.Type().In(i))
        if _, err := fmt.Sscan(os.Args[i+2], value.Interface()); err != nil {
            panic(err)
        }
        arguments[i] = value.Elem()
    }
    result := function.Call(arguments)[0].Interface()
    fmt.Printf("\\n%v", result)
}
`;
}
