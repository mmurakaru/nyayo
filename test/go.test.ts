import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { examples } from "../tools/code-card/examples.ts";
import { compiler, failure, missing, root, run } from "./support/commands.ts";
import { configureCompiler, temporaryDirectory } from "./support/project.ts";

test("Go checks grouped arguments and hides private helpers", (context) => {
  const directory = temporaryDirectory(context, root);
  const entry = join(directory, "main.ts");

  configureCompiler(directory, "@nyayo/go");
  writeFileSync(
    join(directory, examples.go.file),
    examples.go.source + "\nfunc helper() bool { return false }",
  );
  writeFileSync(entry, examples.go.usage + "\ncompact satisfies boolean;");
  run(directory, "node", compiler, "--runExternalCode");
  writeFileSync(
    entry,
    examples.go.usage +
      '\nimport {helper} from "./context.go"; ShouldCompact(1); ShouldCompact(false,2);',
  );

  const errors = failure(directory, "node", compiler, "--runExternalCode");

  assert.match(errors, /TS2305/);
  assert.match(errors, /TS2554/);
  assert.match(errors, /TS2345/);
});

test(
  "Go compiles on first call and dispatches scalar functions",
  { skip: missing("go") },
  (context) => {
    const directory = temporaryDirectory(context, root);

    writeFileSync(
      join(directory, examples.go.file),
      examples.go.source +
        `
func Allow(active bool, price float64) bool { return active && price < 0.5 }
func Count(value uint32) uint32 { return value + 1 }
`,
    );
    writeFileSync(
      join(directory, "main.ts"),
      examples.go.usage +
        `
    import {Allow, Count} from "./context.go";
    console.log(JSON.stringify([compact,ShouldCompact(1,100),Allow(true,0.2),Count(41)]));
  `,
    );

    const output = run(directory, "node", "--import", "@nyayo/go/register", "main.ts");

    assert.deepEqual(JSON.parse(output), [true, false, true, 42]);
  },
);
