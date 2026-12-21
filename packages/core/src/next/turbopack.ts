import type { NextConfig, TurbopackRule } from "./config.types.ts";

export function configureTurbopack(
  configuration: NextConfig["turbopack"],
  extensions: readonly string[],
  packageName: string,
) {
  const rules: Record<string, TurbopackRule> = {};

  for (const extension of extensions) {
    rules[`*${extension}`] = {
      loaders: [`${packageName}/turbopack`],
      as: "*.js",
      condition: { not: { query: /./ } },
    };
  }

  return { ...configuration, rules: { ...rules, ...configuration?.rules } };
}
