import toml from "@nyayo/toml/vite";
import { build } from "rolldown";

await build({
  plugins: [toml()],
  input: "input.mjs",
  output: { file: "dist/rolldown.mjs" },
});
