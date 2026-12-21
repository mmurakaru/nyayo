import { resolve } from "node:path";
import type { NextConfig } from "next";
import withNyayo from "@nyayo/toml/next";

const nextConfig: NextConfig = {
  turbopack: { root: resolve(import.meta.dirname, "../..") },
};

export default withNyayo(nextConfig);
