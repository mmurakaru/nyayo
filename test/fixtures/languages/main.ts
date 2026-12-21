import * as lua from "./math.lua";
import * as ocaml from "./math.ml";
import * as rust from "./math.rs";
import * as zig from "./math.zig";

const total: number = rust.add(10, 11) + zig.add(9, 12);
const positive: boolean = ocaml.positive(total);

console.log(JSON.stringify([total, positive, await lua.add(2, 3)]));
