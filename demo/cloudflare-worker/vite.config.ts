import toml from "@nyayo/toml/vite";
import { cloudflare } from "@cloudflare/vite-plugin";

export default { plugins: [toml(), cloudflare()] };
