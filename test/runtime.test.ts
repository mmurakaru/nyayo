import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { createRuntime } from "@nyayo/core/run";
import { demo, failure, missing, run } from "./support/commands.ts";
import { mapperProject } from "./support/project.ts";

for (const host of ["node", "bun", "nub"]) {
  const preload = host === "bun" ? "--preload" : "--import";
  const skip = host !== "node" && missing(host);

  test(`${host} imports TOML with a preload`, { skip }, () => {
    const program = 'import settings from "./settings.toml"; console.log(settings.server.port);';
    const flags = host === "bun" ? [] : ["--input-type=module"];

    assert.equal(run(demo, host, preload, "@nyayo/toml/register", ...flags, "-e", program), "8080");
  });

  test(`${host} waits for async mapper results`, { skip }, (context) => {
    const directory = mapperProject(context);
    const expected = JSON.stringify({ text: "Review this diff." });

    assert.equal(run(directory, host, preload, "@example/prompt/register", "main.ts"), expected);

    if (host === "nub") return;

    writeFileSync(
      join(directory, "main.cjs"),
      'console.log(JSON.stringify(require("./review.prompt").default));',
    );
    assert.equal(run(directory, host, preload, "@example/prompt/register", "main.cjs"), expected);
  });
}

test("synchronous hosts reject a promise from a non-async transform", (context) => {
  const directory = mapperProject(
    context,
    'transform() { return Promise.resolve({ code: "export default 1;" }); }',
  );
  const error = failure(directory, "node", "--import", "@example/prompt/register", "main.ts");

  assert.match(error, /declared async/);
});

test("two asynchronous mappers keep their worker state separate", (context) => {
  const directory = mapperProject(context);

  writeFileSync(
    join(directory, "counter.mjs"),
    `
    let count = 0;
    export default {
      name: "counter",
      extensions: [".count"],
      async transform() { return { code: "export default " + ++count + ";" }; }
    };
  `,
  );
  writeFileSync(
    join(directory, "main.mjs"),
    `
    import { createRuntime } from "@nyayo/core/run";
    import mapper from "./counter.mjs";
    import first from "./review.prompt";
    const counter = createRuntime(mapper, new URL("./counter.mjs", import.meta.url));
    console.log(first.text, counter.loadSync("a.count", ""), counter.loadSync("b.count", ""));
  `,
  );

  const output = run(directory, "node", "--import", "@example/prompt/register", "main.mjs");

  assert.equal(output, "Review this diff. export default 1; export default 2;");
});

test("an invalid synchronous transform cannot leak an unhandled rejection", () => {
  const runtime = createRuntime(
    {
      name: "invalid",
      extensions: [".invalid"],
      transform() {
        return Promise.reject(new Error("unhandled"));
      },
    },
    new URL(import.meta.url),
  );

  assert.throws(() => runtime.loadSync("data.invalid", ""), /declared async/);
});

test("the Node preload respects application worker data", () => {
  const program = `
    import { Worker } from "node:worker_threads";
    const settings = new URL("./settings.toml", import.meta.url);
    const source = 'import settings from "' + settings + '"; console.log(settings.server.port);';
    new Worker(new URL("data:text/javascript," + encodeURIComponent(source)), {
      workerData: { contentMapperWorker: true }
    });
  `;

  assert.equal(
    run(demo, "node", "--import", "@nyayo/toml/register", "--input-type=module", "-e", program),
    "8080",
  );
});
