import { createRuntime } from "@nyayo/core/run";
import mapper from "./mapper.ts";

export default createRuntime(mapper, new URL("./mapper.js", import.meta.url));
