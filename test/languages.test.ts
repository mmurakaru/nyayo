import assert from "node:assert/strict";
import { copyFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { compiler, failure, fixtures, missing, root, run } from "./support/commands.ts";
import { temporaryDirectory } from "./support/project.ts";

const directory = join(fixtures, "languages");
const languages = [
  ["rust", "rs", "rustc"],
  ["zig", "zig", "zig"],
  ["ocaml", "ml", "ocamlc"],
  ["lua", "lua", "node"],
] as const;

for (const [language, extension, tool] of languages) {
  const file = `math.${extension}`;
  const preload = `@nyayo/${language}/register`;

  test(`${language} exports callable functions`, { skip: missing(tool) }, () => {
    const program = `
      import { add, positive } from "./${file}";
      console.log(JSON.stringify([await add(19, 23), await positive(-0.5), await positive(0.5)]));
    `;

    const output = run(
      directory,
      "node",
      "--import",
      preload,
      "--input-type=module",
      "-e",
      program,
    );

    assert.deepEqual(JSON.parse(output), [42, false, true]);
  });

  test(
    `TypeScript checks ${language} function signatures`,
    { skip: language === "ocaml" && missing(tool) },
    (context) => {
      const project = temporaryDirectory(context, root);
      const configuration = {
        compilerOptions: { noEmit: true, module: "nodenext", types: [], strict: true },
        contentMappers: [{ package: `@nyayo/${language}` }],
        files: ["main.ts"],
      };
      const entry = join(project, "main.ts");
      const imports = `import { add } from "./${file}";`;
      const result =
        language === "lua" ? "Promise<string | number | boolean | null | undefined>" : "number";

      copyFileSync(join(directory, file), join(project, file));
      writeFileSync(join(project, "tsconfig.json"), JSON.stringify(configuration));
      writeFileSync(entry, `${imports} const sum: ${result} = add(1, 2);`);
      run(project, "node", compiler, "--runExternalCode");
      writeFileSync(entry, `${imports} add(1); add({}, 1);`);

      const output = failure(project, "node", compiler, "--runExternalCode");

      assert.match(output, /TS2554/);
      assert.match(output, /TS2345/);
    },
  );
}

test("native integer arguments are checked before compilation", () => {
  const program = 'import { add } from "./math.rs"; add(0.5, 1);';
  const error = failure(
    directory,
    "node",
    "--import",
    "@nyayo/rust/register",
    "--input-type=module",
    "-e",
    program,
  );

  assert.match(error, /add argument 1 must be i32/);
});
