import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";

export const root = resolve(import.meta.dirname, "../..");
export const demo = join(root, "demo");
export const fixtures = join(root, "test/fixtures");
export const compiler = join(root, "node_modules/typescript/bin/tsc");

const { NODE_COMPAT: _, ...environment } = process.env;

export function missing(command: string) {
  const version = command === "zig" || command === "go" ? "version" : "--version";

  return spawnSync(command, [version]).status !== 0 && `${command} is not installed`;
}

function execute(directory: string, command: string, argumentsList: string[]) {
  const result = spawnSync(command, argumentsList, {
    cwd: directory,
    encoding: "utf8",
    env: { ...environment, NEXT_TELEMETRY_DISABLED: "1" },
  });

  if (result.error) throw result.error;

  return result;
}

export function run(directory: string, command: string, ...argumentsList: string[]): string {
  const { status, stdout, stderr } = execute(directory, command, argumentsList);

  assert.equal(status, 0, stdout + stderr);

  return stdout.trim();
}

export function failure(directory: string, command: string, ...argumentsList: string[]): string {
  const { status, stdout, stderr } = execute(directory, command, argumentsList);

  assert.ok(status !== null && status !== 0, `Expected ${command} to report an error`);

  return (stdout + stderr).trim();
}
