import type { NextConfig, WebpackHook } from "./config.types.ts";

export function addWebpackLoader(
  previous: NextConfig["webpack"],
  test: RegExp,
  use: string,
): WebpackHook {
  return (configuration, context) => {
    const configured = previous ? previous(configuration, context) : configuration;

    configured.module.rules.push({ test, resourceQuery: /^$/, resourceFragment: /^$/, use });

    return configured;
  };
}
