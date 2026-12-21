import { resolve } from "node:path";
import { promisify } from "node:util";
import webpack from "webpack";

const build = promisify(webpack);
const result = await build({
  entry: "./input.mjs",
  target: "node",
  mode: "none",
  module: {
    rules: [{ test: /\.toml$/, loader: "@nyayo/toml/webpack" }],
  },
  output: {
    path: resolve("dist/webpack"),
    filename: "main.cjs",
  },
});

if (result.hasErrors()) throw new Error(result.toString("errors-only"));
