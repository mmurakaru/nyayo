import type { Node } from "web-tree-sitter";
import type { Result } from "../mapper.types.ts";

export type LanguageOptions = {
  name: string;
  extensions: readonly string[];
  grammar: URL;
  generate(root: Node, source: string): Result;
};
