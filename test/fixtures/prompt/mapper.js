import { defineMapper } from "@nyayo/core";
import manifest from "./package.json" with { type: "json" };

export default defineMapper({
  name: "prompt",
  extensions: manifest.typescript.contentMapper.extensions,
  async transform(source) {
    const text = await Promise.resolve(source.trim());

    return { code: "export default " + JSON.stringify({ text }) + " as const;" };
  },
});
