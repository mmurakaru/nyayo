import { execFile } from "node:child_process";

import type { ScriptOptions, ScriptValue, Session, SessionListScript } from "./rex.types.ts";

export type { ScriptOptions, ScriptValue, Session } from "./rex.types.ts";

export function runScript(
  source: SessionListScript,
  options: ScriptOptions,
): Promise<{ sessions: Session[] | null }>;
export function runScript(source: string, options: ScriptOptions): Promise<ScriptValue>;
export async function runScript(source: string, options: ScriptOptions): Promise<ScriptValue> {
  const { session, block, args = {} } = options;

  if (!session.trim() || !block.trim()) throw new TypeError("Select a Rex session and block.");

  const argumentsList = [
    "do",
    "-",
    "-s",
    session,
    "-b",
    block,
    "--args",
    JSON.stringify(args),
    "--json",
  ];
  const output = await new Promise<string>((resolve, reject) => {
    const child = execFile("rex", argumentsList, { encoding: "utf8" }, (error, stdout) => {
      if (error) reject(error);
      else resolve(stdout);
    });

    child.stdin?.on("error", reject);
    child.stdin?.end(source);
  });

  return output.trim() ? JSON.parse(output) : null;
}
