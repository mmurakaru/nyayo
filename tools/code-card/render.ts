import { fileURLToPath } from "node:url";
import { mkdirSync, writeFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";
import { codeToTokens } from "shiki";
import { banner, examples } from "./examples.ts";
import { drawBanner } from "./trail.ts";

import type { Example, Theme } from "./render.types.ts";

const font = "JetBrains Mono";
const fontFiles = ["400Regular", "700Bold"].map((style) =>
  import.meta.resolve(`@expo-google-fonts/jetbrains-mono/${style}/JetBrainsMono_${style}.ttf`),
);
const colors = {
  light: {
    ink: "#24292f",
    muted: "#59636e",
    panel: "#faf9f6",
    border: "#d0d7de",
    hint: "#ffffff",
    accent: "#0969da",
  },
  dark: {
    ink: "#f0f3f6",
    muted: "#acb4be",
    panel: "#0d1017",
    border: "#33373e",
    hint: "#1b202b",
    accent: "#79c0ff",
  },
};
const size = 24;
const spacing = 38;

function raster(width: number, height: number, drawing: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" font-family="${font}" font-size="${size}">${drawing}</svg>`;

  return new Resvg(svg, {
    font: {
      fontFiles: fontFiles.map((file) => fileURLToPath(file)),
      loadSystemFonts: false,
      defaultFontFamily: font,
    },
    fitTo: { mode: "zoom", value: 2 },
  })
    .render()
    .asPng();
}

async function highlight(
  source: string,
  lang: Example["language"],
  theme: Theme,
  x: number,
  y: number,
) {
  const result = await codeToTokens(source, {
    lang,
    theme: theme === "dark" ? "night-owl" : "night-owl-light",
  });
  const lines = result.tokens.map((tokens, row) => {
    const spans = tokens.map(({ content, color }) => {
      const text = content.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

      return `<tspan fill="${color ?? colors[theme].ink}">${text}</tspan>`;
    });

    return `<text x="${x}" y="${y + row * spacing}" xml:space="preserve">${spans.join("")}</text>`;
  });

  return lines.join("");
}

function measure(source: string) {
  const lines = source.split("\n");

  return {
    width: Math.ceil(Math.max(...lines.map((line) => line.length)) * size * 0.6),
    height: lines.length * spacing,
  };
}

function editor(file: string, width: number, height: number, theme: Theme, shadow = true) {
  const { panel, muted, border } = colors[theme];

  return `<rect width="${width}" height="${height}" rx="18" fill="${panel}" stroke="${border}" stroke-width="1.5" filter="${shadow ? "url(#shadow)" : "none"}"/>
    <circle cx="25" cy="25" r="8" fill="#ff6058"/>
    <circle cx="51" cy="25" r="8" fill="#ffbd2e"/>
    <circle cx="77" cy="25" r="8" fill="#28c840"/>
    <text x="105" y="31" fill="${muted}" font-size="18" font-weight="700">${file}</text>`;
}

async function typeHint(usage: string, hover: string, theme: Theme, x: number, baseline: number) {
  const { muted, hint, accent } = colors[theme];
  const variable = hover.split(":")[0]?.slice(6);
  const lastLine = usage.split("\n").at(-1);
  const column = variable && lastLine ? lastLine.indexOf(variable) : -1;

  if (!variable || column < 0 || !usage.includes(`const ${variable} =`))
    throw new Error(`Missing hover target for ${hover}`);

  const start = x + Math.round(column * size * 0.6);
  const underline = measure(variable).width;
  const popup = measure(hover);

  return `<defs>
      <filter id="popup" x="-25%" y="-50%" width="150%" height="220%">
        <feDropShadow dx="0" dy="5" stdDeviation="7" flood-opacity="${theme === "dark" ? ".42" : ".1"}"/>
      </filter>
    </defs>
      <path d="M${start} ${baseline + 6}h${underline}" stroke="${accent}" stroke-dasharray="2 3" stroke-width="2"/>
      <rect rx="11" filter="url(#popup)" x="${start - 8}" y="${baseline + 19}" width="${popup.width + 46}" height="${popup.height + 34}" fill="${hint}" stroke="${muted}" stroke-opacity=".28" stroke-width="1.5"/>
      ${await highlight(hover, "ts", theme, start + 15, baseline + 63)}

  `;
}

async function packageCard(example: Example, theme: Theme) {
  const { file, language, source, usage, hover } = example;
  const back = measure(source);
  const front = measure(usage);
  const popup = measure(hover);
  const width = Math.max(830, back.width + 90, front.width + 90, popup.width + 220);
  const top = 98 + back.height;
  const height = 150 + front.height + popup.height;
  const baseline = 60 + front.height;
  const drawing = `
    <defs>
      <filter id="shadow" x="-25%" y="-50%" width="150%" height="220%">
        <feDropShadow dx="0" dy="11" stdDeviation="16" flood-opacity="${theme === "dark" ? ".64" : ".16"}"/>
      </filter>
    </defs>
    <g transform="translate(58 44)">
      ${editor(file, width, top + 46, theme)}
      ${await highlight(source, language, theme, 42, 98)}
    </g>
    <g transform="translate(180 ${top + 44})">
      ${editor("main.ts", width + 60, height, theme)}
      ${await highlight(usage, "ts", theme, 42, 98)}
      ${await typeHint(usage, hover, theme, 42, baseline)}
    </g>`;

  return raster(width + 298, top + height + 110, drawing);
}

async function renderTheme(theme: Theme) {
  await Promise.all(
    Object.entries(examples).map(async ([name, example]) => {
      const directory = `packages/${name}/assets`;

      mkdirSync(directory, { recursive: true });
      writeFileSync(`${directory}/code-${theme}.png`, await packageCard(example, theme));
    }),
  );

  const window = raster(
    840,
    440,
    `${editor("main.ts", 840, 440, theme, false)}
    ${await highlight(banner, "ts", theme, 48, 93)}
    ${await typeHint(banner, examples.rust.hover, theme, 48, 93 + measure(banner).height - spacing)}`,
  );

  mkdirSync(".github/assets", { recursive: true });
  writeFileSync(`.github/assets/banner-${theme}.svg`, drawBanner(theme, window.toString("base64")));
}

await Promise.all([renderTheme("light"), renderTheme("dark")]);
