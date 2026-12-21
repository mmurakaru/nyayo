import { execFileSync } from "node:child_process";
import { createBindings } from "@nyayo/core/native";
import { load } from "koffi";

export const bind: ReturnType<typeof createBindings> = createBindings({
  extension: "zig",
  load,
  wrapper({ name, result }, index, parameters, argumentsList) {
    return `export fn nyayo_${index}(${parameters}) ${result} {
    return ${name}(${argumentsList});
}`;
  },
  compile(directory, library) {
    execFileSync(
      "zig",
      ["build-lib", "module.zig", "-dynamic", "-O", "ReleaseSafe", `-femit-bin=${library}`],
      { cwd: directory },
    );
  },
});
