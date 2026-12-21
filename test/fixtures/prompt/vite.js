import { createHosts } from "@nyayo/core/hosts";
import manifest from "./package.json" with { type: "json" };

const hosts = createHosts(manifest, new URL("./mapper.js", import.meta.url));

export default hosts.vite;
