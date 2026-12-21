import type { Theme } from "./render.types.ts";

function bend(start: number, first: number, second: number, end: number, progress: number) {
  const remaining = 1 - progress;

  return (
    start * remaining ** 3 +
    3 * first * remaining ** 2 * progress +
    3 * second * remaining * progress ** 2 +
    end * progress ** 3
  );
}

function trailPoint(index: number) {
  const progress = index / 80;

  if (progress <= 1) {
    return { x: bend(86, 358, -94, 210, progress), y: bend(434, 310, 240, 136, progress) };
  }

  return { x: bend(210, 390, 548, 640, progress - 1), y: bend(136, 74, 16, 270, progress - 1) };
}

const left = Array.from({ length: 161 }, (_, index) => trailPoint(index));
const right = left.map(({ x, y }) => ({ x: 1280 - x, y: 540 - y }));
const trail = [...left, ...right];

function halftone(angle: number, offset: number, color: string, bias = 0) {
  const dots = [];
  const radians = (angle * Math.PI) / 180;
  const cosine = Math.cos(radians);
  const sine = Math.sin(radians);

  for (let column = -700; column < 700; column += 13) {
    for (let row = -700; row < 700; row += 13) {
      const x = 640 + column * cosine - row * sine;
      const y = 270 + column * sine + row * cosine;

      if (x < 15 || x > 1265 || y < 10 || y > 530) continue;

      if (x > 230 && x < 1050 && y > 98 && y < 442) continue;

      let distance = Infinity;

      for (const point of trail) {
        distance = Math.min(distance, (x - point.x) ** 2 + (y - point.y - offset) ** 2);
      }

      const strength = 1 + bias * (x / 640 - 1);
      const radius = (4.6 - Math.sqrt(distance) / 14) * strength;

      if (radius < 1) continue;

      dots.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${radius.toFixed(1)}"/>`);
    }
  }

  return `<g fill="${color}">${dots.join("")}</g>`;
}

export function drawBanner(theme: Theme, code: string) {
  const dark = theme === "dark";
  const ink = dark ? "#f5f2e9" : "#231f20";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="540" viewBox="0 0 1280 540" role="img" aria-label="Nyayo">
  <style>#trail g{mix-blend-mode:${dark ? "screen" : "multiply"}}@media(prefers-reduced-motion:reduce){#trail{mask:none}}</style>
  <defs>
    <filter id="ink" x="-25%" y="-25%" width="150%" height="150%">
      <feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="3" seed="7" result="noise"/>
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="120" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <mask id="reveal" maskUnits="userSpaceOnUse" x="0" y="0" width="1280" height="540">
      <circle cx="640" cy="270" r="800" fill="white" filter="url(#ink)">
        <animate attributeName="r" values="130;800" dur="4s" fill="freeze" calcMode="spline" keySplines=".22 .61 .36 1"/>
      </circle>
    </mask>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="150%">
      <feDropShadow dx="0" dy="11" stdDeviation="16" flood-opacity="${dark ? ".64" : ".17"}"/>
    </filter>
  </defs>
  <g id="trail" mask="url(#reveal)">
    ${halftone(15, 21, "#00b3ff", -0.5)}
    ${halftone(-15, -12, "#fc4f9d")}
    ${halftone(0, -21, "#ffd900", 0.5)}
    ${halftone(45, 4, ink, -0.12)}
  </g>
  <path d="M37 32v16m-8-8h16M1243 32v16m-8-8h16M37 492v16m-8-8h16M1243 492v16m-8-8h16" stroke="${ink}" opacity=".45"/>
  <image x="220" y="50" width="840" height="440" filter="url(#shadow)" href="data:image/png;base64,${code}"/>
  <rect x="220" y="50" width="840" height="440" rx="16" fill="none" stroke="${ink}" stroke-opacity=".16"/>
</svg>\n`;
}
