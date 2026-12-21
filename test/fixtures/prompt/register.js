import { register } from "@nyayo/core/register";
import { createRuntime } from "@nyayo/core/run";
import mapper from "./mapper.js";

await register(createRuntime(mapper, new URL("./mapper.js", import.meta.url)));
