import toml from "@nyayo/toml/vite";
import { rollup } from "rollup";

const bundle = await rollup({ plugins: [toml()], input: "input.mjs" });

try {
  await bundle.write({ format: "esm", file: "dist/rollup.mjs" });
} finally {
  await bundle.close();
}
