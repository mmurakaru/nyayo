import { resolve } from "node:path";
import { promisify } from "node:util";
import withNyayo from "@nyayo/toml/next";
import webpack from "webpack";

const config = withNyayo({
  webpack(configuration) {
    configuration.module.rules.push({ resourceQuery: /raw/, type: "asset/source" });

    return configuration;
  },
});
const build = promisify(webpack);
const result = await build(
  config.webpack({
    entry: "./query.mjs",
    target: "node",
    mode: "none",
    module: { rules: [] },
    output: {
      path: resolve("dist/query"),
      filename: "main.cjs",
    },
  }),
);

if (result.hasErrors()) throw new Error(result.toString("errors-only"));
