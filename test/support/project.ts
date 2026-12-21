import {
  cpSync,
  mkdirSync,
  readFileSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fixtures, root } from "./commands.ts";

import type { TestContext } from "node:test";

export function temporaryDirectory(context: TestContext, parent = tmpdir()): string {
  const path = mkdtempSync(join(parent, ".nyayo-"));

  context.after(() => rmSync(path, { recursive: true, force: true }));

  return path;
}

export function configureCompiler(
  directory: string,
  packageName: string,
  extensions?: string[],
): void {
  const configuration = {
    compilerOptions: { strict: true, noEmit: true, module: "nodenext", types: [] },
    contentMappers: [{ package: packageName, extensions }],
    files: ["main.ts"],
  };

  writeFileSync(join(directory, "tsconfig.json"), JSON.stringify(configuration));
}

export function mapperProject(context: TestContext, transform?: string, extensions?: string[]) {
  const directory = temporaryDirectory(context);
  const dependency = join(directory, "node_modules/@example/prompt");
  const scope = join(directory, "node_modules/@nyayo");

  mkdirSync(scope, { recursive: true });
  symlinkSync(join(root, "packages/core"), join(scope, "core"));
  cpSync(join(fixtures, "prompt"), dependency, { recursive: true });

  if (extensions) {
    const file = join(dependency, "package.json");
    const manifest = JSON.parse(readFileSync(file, "utf8"));

    manifest.typescript.contentMapper.extensions = extensions;
    writeFileSync(file, JSON.stringify(manifest));
  }

  if (transform) {
    const source = `export default { name: "prompt", extensions: ${JSON.stringify(extensions ?? [".prompt"])}, ${transform} };`;

    writeFileSync(join(dependency, "mapper.js"), source);
  }

  writeFileSync(join(directory, "review.prompt"), "Review this diff.\n");
  writeFileSync(
    join(directory, "main.ts"),
    'import prompt from "./review.prompt"; console.log(JSON.stringify(prompt));',
  );
  configureCompiler(directory, "@example/prompt", extensions);

  return directory;
}
