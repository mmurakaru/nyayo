import type { BundledLanguage } from "shiki";

export type Example = {
  file: string;
  language: BundledLanguage;
  source: string;
  usage: string;
  hover: string;
};

export type Theme = "light" | "dark";
