import toml from "@nyayo/toml/esbuild";

const { outputs } = await Bun.build({
  target: "node",
  plugins: [toml()],
  entrypoints: ["input.mjs"],
});

const entry = outputs.find((output) => output.kind === "entry-point");

if (!entry) throw new Error("Bun produced no entry point.");

process.stdout.write(await entry.text());
