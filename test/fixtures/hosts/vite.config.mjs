import toml from "@nyayo/toml/vite";

export default {
  plugins: [toml()],
  build: { ssr: "input.mjs", outDir: "dist/vite" },
};
