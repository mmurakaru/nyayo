import { createHosts, type Hosts } from "@nyayo/core/hosts";
import manifest from "../package.json" with { type: "json" };

export const { vite, esbuild, withNyayo, loader }: Hosts = createHosts(
  manifest,
  new URL("./mapper.js", import.meta.url),
);

export default loader;
