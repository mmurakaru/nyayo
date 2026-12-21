import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export function createProject(source: string): string {
  const directory = mkdtempSync(join(tmpdir(), "nyayo-ocaml-"));

  writeFileSync(join(directory, "input.ml"), source);

  return directory;
}

export function withProject<Result>(source: string, run: (directory: string) => Result): Result {
  const directory = createProject(source);

  try {
    return run(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
