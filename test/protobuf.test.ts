import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { examples } from "../tools/code-card/examples.ts";
import { compiler, failure, missing, root, run } from "./support/commands.ts";
import { configureCompiler, temporaryDirectory } from "./support/project.ts";

test("Protobuf messages expose typed codecs and preserve nested values", (context) => {
  const directory = temporaryDirectory(context, root);
  const entry = join(directory, "main.ts");
  const source =
    examples.protobuf.usage +
    `
    import { Trace } from "./trace.proto";
    const request: InferenceRequest = InferenceRequest.decode(bytes);
    const encoded = Trace.encode({steps:[{tokens:request.maxTokens}],id:"9007199254740993",tags:{model:request.model}});
    const trace = Trace.decode(encoded);
    trace.steps[0].tokens satisfies number;
    console.log(JSON.stringify(trace));
  `;

  configureCompiler(directory, "@nyayo/protobuf");
  writeFileSync(join(directory, examples.protobuf.file), examples.protobuf.source);
  writeFileSync(
    join(directory, "trace.proto"),
    `
    syntax = "proto3";
    package gateway;
    message Trace {
      message Step { uint32 tokens = 1; }
      repeated Step steps = 1;
      uint64 id = 2;
      map<string,string> tags = 3;
    }
  `,
  );
  writeFileSync(entry, source);
  run(directory, "node", compiler, "--runExternalCode");

  const output = run(directory, "node", "--import", "@nyayo/protobuf/register", "main.ts");

  assert.deepEqual(JSON.parse(output), {
    steps: [{ tokens: 4096 }],
    id: "9007199254740993",
    tags: { model: "reviewer" },
  });
  writeFileSync(
    entry,
    source + '\nInferenceRequest.encode({maxTokens:"bad"}); trace.steps[0].missing;',
  );

  const errors = failure(directory, "node", compiler, "--runExternalCode");

  assert.match(errors, /TS2322/);
  assert.match(errors, /TS2339/);
});

test("inference messages match protoc wire bytes", { skip: missing("protoc") }, (context) => {
  const directory = temporaryDirectory(context, root);

  writeFileSync(join(directory, examples.protobuf.file), examples.protobuf.source);
  writeFileSync(
    join(directory, "main.ts"),
    examples.protobuf.usage + "\nprocess.stdout.write(bytes);",
  );

  const expected = execFileSync("protoc", ["--encode=InferenceRequest", "inference.proto"], {
    cwd: directory,
    input: 'model: "reviewer" max_tokens: 4096',
  });
  const actual = execFileSync(
    process.execPath,
    ["--import", "@nyayo/protobuf/register", "main.ts"],
    { cwd: directory },
  );

  assert.deepEqual(actual, expected);
});
