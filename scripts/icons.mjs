// Builds assets/typing.svg, assets/stack.svg and the assets/link-*.svg buttons. Run: node scripts/icons.mjs
// Logos come from Simple Icons (CC0).
import { writeFile } from "node:fs/promises";
import { C, fontFace } from "./theme.mjs";

const LINES = ["Backends in Spring Boot", "Firmware on the ESP32", "Interfaces in Figma"];
const STACK = [ // [Simple Icons name, label, tile color, logo color]
  ["openjdk", "Java", "#e76f00"], ["springboot", "Spring Boot", "#5a9e32"], ["go", "Go", "#00a0c6"],
  ["javascript", "JavaScript", "#f7df1e", "#1b1b1b"], ["html5", "HTML", "#e34f26"], ["css", "CSS", "#663399"], ["figma", "Figma", "#2c2c2c"],
  ["cplusplus", "C++", "#00599c"], ["espressif", "ESP32", "#e7352c"], ["arduino", "Arduino", "#00878f"],
  ["mqtt", "MQTT", "#660066"], ["firebase", "Firebase", "#dd2c00"], ["autodesk", "Fusion 360", "#1f1f1f"], ["davinciresolve", "DaVinci", "#233a51"],
];
const LINKS = {
  portfolio: ["#f05a28", `<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/>`],
  linkedin: ["#0a66c2", `<path d="M5.5 10v9M10.5 19v-9M10.5 14c0-5 8-5 8 0v5"/><path d="M5.5 5.5h0" stroke-width="3"/>`],
  contact: ["#0f8f7f", `<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7.5L12 13.5l8.5-6"/>`],
};
const out = (name, svg) => writeFile(new URL(`../assets/${name}`, import.meta.url), svg);

/* Typing line. The gray reads on both GitHub themes. */
const mono = await fontFace("M", "JetBrains+Mono", 500, LINES.join(""));
const ADV = 18, HOLD = 4, LOOP = LINES.length * HOLD, slot = 100 / LINES.length;
const typed = LINES.map((l, i) => {
  const w = l.length * ADV, x = (700 - w) / 2, at = (f) => (i * slot + f * slot).toFixed(2) + "%";
  return `<style>.r${i}{animation:r${i} ${LOOP}s infinite}@keyframes r${i}{0%,${at(0)}{width:0;animation-timing-function:steps(${l.length})}${at(0.4)},${at(0.86)}{width:${w}px;animation-timing-function:steps(${l.length})}${at(0.99)},100%{width:0}}</style>
<clipPath id="c${i}"><rect class="r${i}" x="${x}" y="0" width="${i ? 0 : w}" height="60"/></clipPath><text x="${x}" y="40" clip-path="url(#c${i})">${l}</text>`;
}).join("\n");
await out("typing.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 60" role="img" aria-label="${LINES.join(". ")}.">
<style>${mono}text{font:500 30px M,ui-monospace,Consolas,monospace;fill:${C.muted}}@media (prefers-reduced-motion:reduce){rect{animation:none!important}}</style>
${typed}
</svg>`);

/* Tech stack: two rows of labelled tiles */
const sans = await fontFace("S", "Bricolage+Grotesque", 600, STACK.map((s) => s[1]).join(""));
const tiles = await Promise.all(STACK.map(async ([slug, label, bg, fg = "#fff"], i) => {
  const res = await fetch(`https://cdn.jsdelivr.net/npm/simple-icons@15/icons/${slug}.svg`);
  if (!res.ok) throw new Error(`No icon ${slug}`);
  const d = (await res.text()).match(/ d="([^"]+)"/)[1];
  const x = 16 + (i % 7) * 140, y = 8 + Math.floor(i / 7) * 146;
  return `<g transform="translate(${x + 21} ${y})"><rect width="86" height="86" rx="21" fill="${bg}"/><path transform="translate(19 19) scale(2)" fill="${fg}" d="${d}"/><text x="43" y="114">${label}</text></g>`;
}));
await out("stack.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 282" role="img" aria-label="${STACK.map((s) => s[1]).join(", ")}">
<style>${sans}text{font:600 19px S,system-ui,sans-serif;fill:${C.muted};text-anchor:middle}</style>
${tiles.join("\n")}
</svg>`);

for (const [id, [bg, icon]] of Object.entries(LINKS)) await out(`link-${id}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 86 86" role="img" aria-label="${id}">
<rect width="86" height="86" rx="21" fill="${bg}"/><g transform="translate(17 17) scale(2.17)" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${icon}</g>
</svg>`);
