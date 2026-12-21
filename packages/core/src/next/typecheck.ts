import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";

import type { NextManifest } from "./config.types.ts";

const execute = promisify(execFile);

export async function checkProject(
  directory: string,
  mapperName: string,
  configuration = "tsconfig.json",
): Promise<void> {
  const require = createRequire(join(directory, "package.json"));
  const { version }: { version: string } = require("typescript/package.json");
  const [major = 0, minor = 0] = version.split(".").map(Number);

  if (major < 7 || (major === 7 && minor < 1)) {
    throw new Error(`${mapperName} requires TypeScript 7.1 or later. Found ${version}.`);
  }

  if (!existsSync(join(directory, "next-env.d.ts"))) {
    const manifest = require.resolve("next/package.json");
    const { bin }: NextManifest = require(manifest);
    const next = resolve(dirname(manifest), bin.next);

    await execute(process.execPath, [next, "typegen"], { cwd: directory });
  }

  const entry = pathToFileURL(require.resolve("typescript/async"));
  const compiler: typeof import("typescript/async") = await import(entry.href);
  const api = new compiler.API({ cwd: directory, runExternalCode: true });

  try {
    const path = resolve(directory, configuration);
    const snapshot = await api.createSnapshot({ openProjects: [path] });
    const project = snapshot.getConfiguredProject(path);

    if (!project) throw new Error(`Cannot load TypeScript project ${path}.`);

    const { program } = project;
    const diagnostics = await Promise.all([
      program.getConfigFileParsingDiagnostics(),
      program.getProgramDiagnostics(),
      program.getGlobalDiagnostics(),
      program.getSyntacticDiagnostics(),
      program.getBindDiagnostics(),
      program.getSemanticDiagnostics(),
    ]);
    const errors = diagnostics
      .flat()
      .filter((problem) => problem.category === compiler.DiagnosticCategory.Error);

    if (errors.length) {
      const problems = compiler.sortAndDeduplicateDiagnostics(errors);

      throw new Error(compiler.formatDiagnostics(problems, api));
    }
  } finally {
    await api.close();
  }
}
