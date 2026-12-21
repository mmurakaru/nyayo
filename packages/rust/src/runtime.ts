import { execFileSync } from "node:child_process";
import { createBindings } from "@nyayo/core/native";
import { load } from "koffi";

export const bind: ReturnType<typeof createBindings> = createBindings({
  extension: "rs",
  load,
  wrapper({ name, result }, index, parameters, argumentsList) {
    return `#[no_mangle]
pub extern "C" fn nyayo_${index}(${parameters}) -> ${result} {
    ${name}(${argumentsList})
}`;
  },
  compile(directory, library) {
    execFileSync("rustc", ["--edition=2021", "--crate-type=cdylib", "module.rs", "-o", library], {
      cwd: directory,
    });
  },
});
