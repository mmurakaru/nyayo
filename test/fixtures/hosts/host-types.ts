import type { Plugin as VitePlugin } from "vite";
import type { Plugin as RollupPlugin } from "rollup";
import type { Plugin as RolldownPlugin } from "rolldown";
import type { Plugin as EsbuildPlugin } from "esbuild";
import type { NextConfig } from "next";
import vite from "@nyayo/toml/vite";
import esbuild from "@nyayo/toml/esbuild";
import { withNyayo } from "@nyayo/toml/next";

vite() satisfies VitePlugin;
vite() satisfies RollupPlugin;
vite() satisfies RolldownPlugin;
esbuild() satisfies EsbuildPlugin;
withNyayo() satisfies NextConfig;

const typed: NextConfig = { reactStrictMode: true, turbopack: { root: "/app" } };

withNyayo(typed) satisfies NextConfig;
withNyayo({
  reactStrictMode: true,
  turbopack: { root: "/app" },
  compiler: { removeConsole: true },
});

const configured = withNyayo({ typescript: { ignoreBuildErrors: false } });

configured.typescript.ignoreBuildErrors satisfies true;
