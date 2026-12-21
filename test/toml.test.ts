import assert from "node:assert/strict";
import { test } from "node:test";
import runtime from "../packages/toml/src/runtime.ts";

test("TOML preserves nested tables, dates, special numbers and quoted keys", async () => {
  const code = runtime.loadSync(
    "data.toml",
    `
    "__proto__" = "value"
    numbers = [9007199254740993, -inf, nan, -0.0]
    [[events]]
    date = 2026-01-02
    tags = ["one", "two"]
  `,
  );

  assert.deepEqual((await import(`data:text/javascript,${encodeURIComponent(code)}`)).default, {
    ["__proto__"]: "value",
    numbers: [9007199254740993n, -Infinity, NaN, -0],
    events: [{ date: "2026-01-02", tags: ["one", "two"] }],
  });
});

test("the TOML runtime leaves other files and query imports alone", () => {
  assert.ok(runtime.claims("profile.local.toml"));

  for (const path of ["profiletoml", "profile.ini", "profile.toml?raw", "profile.toml#section"]) {
    assert.equal(runtime.claims(path), false, path);
  }
});

test("both loaders report TOML errors after Unicode and Windows line breaks", async () => {
  const source = 'title = "🌍"\r\n[server]\r\nport\r\n';
  const location = /settings\.toml:3:5: Invalid TOML document/;

  assert.throws(() => runtime.loadSync("settings.toml", source), location);
  await assert.rejects(runtime.load("settings.toml", source), location);
});
