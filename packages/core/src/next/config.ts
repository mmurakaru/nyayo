import { configureTurbopack } from "./turbopack.ts";
import { checkProject } from "./typecheck.ts";
import { addWebpackLoader } from "./webpack.ts";

import type { Runtime } from "../run.types.ts";
import type { BuildMetadata, ConfiguredNext, NextConfig, NextPlugin } from "./config.types.ts";

export type { NextConfig, NextPlugin } from "./config.types.ts";

export function createNextPlugin(runtime: Runtime, packageName: string): NextPlugin {
  const { mapper, filter } = runtime;

  function withNyayo(): ConfiguredNext;
  function withNyayo<Configuration extends NextConfig>(
    configuration: Configuration,
  ): ConfiguredNext<Configuration>;
  function withNyayo(configuration: NextConfig = {}): NextConfig {
    const { turbopack, webpack } = configuration;
    const configured = {
      ...configuration,
      turbopack: configureTurbopack(turbopack, mapper.extensions, packageName),
      webpack: addWebpackLoader(webpack, filter, `${packageName}/webpack`),
    };

    if (configuration.typescript?.ignoreBuildErrors) return configured;

    return enableTypeChecking(configured, mapper.name);
  }

  return withNyayo;
}

function enableTypeChecking(configuration: NextConfig, mapperName: string): NextConfig {
  const { compiler, typescript } = configuration;

  return {
    ...configuration,
    typescript: { ...typescript, ignoreBuildErrors: true },
    compiler: {
      ...compiler,
      async runAfterProductionCompile(metadata: BuildMetadata) {
        await compiler?.runAfterProductionCompile?.(metadata);
        await checkProject(metadata.projectDir, mapperName, typescript?.tsconfigPath);
      },
    },
  };
}
