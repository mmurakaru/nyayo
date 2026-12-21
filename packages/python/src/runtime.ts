import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { finished } from "node:stream/promises";
import type { PythonValue } from "./runtime.types.ts";

const execute = promisify(execFile);
const runner = fileURLToPath(new URL("../python/invoke.py", import.meta.url));

export function bind(source: string) {
  return (name: string) =>
    async (...parameters: PythonValue[]): Promise<PythonValue> => {
      const input = JSON.stringify({ source, name, parameters }, (_, value) => {
        if (Number.isNaN(value) || value === Infinity || value === -Infinity) {
          throw new TypeError("Python arguments must contain finite numbers.");
        }

        return value;
      });
      const execution = execute("python3", ["-X", "utf8", runner], { encoding: "utf8" });
      const stream = execution.child.stdin;
      const [{ stdout }] = await Promise.all([execution, stream && finished(stream.end(input))]);

      return JSON.parse(stdout);
    };
}
