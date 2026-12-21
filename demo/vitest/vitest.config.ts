import toml from "@nyayo/toml/vite";
import { defineConfig } from "vitest/config";

export default defineConfig({ plugins: [toml()] });
