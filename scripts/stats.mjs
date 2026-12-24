// Draws assets/stats.svg and assets/activity.svg from the public contribution calendar.
// Run: node scripts/stats.mjs [username]. The workflow runs it every day.
import { writeFile } from "node:fs/promises";
import { C, fontFace } from "./theme.mjs";

const USER = process.argv[2] ?? process.env.GITHUB_REPOSITORY_OWNER ?? "yafiap";
const res = await fetch(`https://github.com/users/${USER}/contributions`);
if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
const html = await res.text();

const counts = new Map([...html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>\s*([\d,]+) contributions?/g)]
  .map(([, id, n]) => [id, +n.replace(/,/g, "")]));
const days = [...html.matchAll(/<td[^>]*data-date="([\d-]+)"[^>]*\bid="([^"]+)"/g)]
  .map(([, date, id]) => ({ date, n: counts.get(id) ?? 0 }))
  .sort((a, b) => a.date.localeCompare(b.date));
const total = +(html.match(/([\d,]+)\s+contributions?\s+in the last year/)?.[1].replace(/,/g, "") ?? NaN);
const sum = days.reduce((s, d) => s + d.n, 0);
// Fail loudly instead of publishing wrong numbers if GitHub changes the page.
if (days.length < 300 || sum !== total) throw new Error(`Unexpected page: ${days.length} days, ${sum} counted, ${total} stated`);

let run = 0, streak = 0;
for (const d of days) streak = Math.max(streak, (run = d.n ? run + 1 : 0));
const active = days.filter((d) => d.n).length;
const font = await fontFace("S", "Bricolage+Grotesque", 600, "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ");
const out = (name, svg) => writeFile(new URL(`../assets/${name}`, import.meta.url), svg);
const panel = (w, h) => `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="13" fill="${C.bg}" stroke="${C.line}" stroke-width="2"/>`;

/* Three numbers, the middle one in a ring showing active days out of the year */
const LEN = 2 * Math.PI * 58, share = active / days.length;
await out("stats.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 220" role="img" aria-label="${total} contributions in the last year, ${active} active days, longest streak ${streak} days">
<style>
${font}
text{font:600 19px S,system-ui,sans-serif;fill:${C.muted};text-anchor:middle}
.n{font-size:48px;letter-spacing:-1px;fill:${C.fg}}
</style>
${panel(760, 220)}
<path d="M253 45v130M507 45v130" stroke="${C.line}" stroke-width="2"/>
<text class="n" x="127" y="112">${total}</text><text x="127" y="148">Contributions</text>
<circle cx="380" cy="86" r="58" fill="none" stroke="${C.line}" stroke-width="7"/>
<circle cx="380" cy="86" r="58" fill="none" stroke="${C.accent}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(LEN * share).toFixed(1)} ${LEN.toFixed(1)}" transform="rotate(-90 380 86)"/>
<text class="n" x="380" y="103">${active}</text><text x="380" y="186">Active days</text>
<text class="n" x="633" y="112">${streak}</text><text x="633" y="148">Longest streak</text>
</svg>`);

/* Contributions per week as an area chart */
const weeks = [];
days.forEach((d, i) => { const w = Math.floor(i / 7); weeks[w] ??= { date: d.date, n: 0 }; weeks[w].n += d.n; });
const peak = Math.max(...weeks.map((w) => w.n)), step = [5, 10, 20, 25, 50, 100, 200].find((v) => peak / v <= 4) ?? 500;
const top = Math.ceil(peak / step) * step;
const W = 1000, H = 340, L = 66, R = 28, T = 34, B = 280;
const x = (i) => L + (i / (weeks.length - 1)) * (W - L - R), y = (n) => B - (n / top) * (B - T);
const line = weeks.map((w, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(w.n).toFixed(1)}`).join("");
const grid = Array.from({ length: top / step + 1 }, (_, i) => i * step)
  .map((v) => `<path d="M${L} ${y(v)}H${W - R}" stroke="#21262d"/><text x="${L - 14}" y="${y(v) + 6}" text-anchor="end">${v}</text>`).join("");
const months = weeks.map((w, i) => ({ i, m: w.date.slice(0, 7) })).filter((w, i, a) => i && w.m !== a[i - 1].m && w.i < weeks.length - 1)
  .map((w) => `<text x="${x(w.i).toFixed(1)}" y="${B + 32}" text-anchor="middle">${new Date(w.m + "-01").toLocaleString("en", { month: "short", timeZone: "UTC" })}</text>`).join("");
const pi = weeks.findIndex((w) => w.n === peak);
await out("activity.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Contributions per week over the last year, peaking at ${peak} in one week">
<defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="${C.accent}" stop-opacity=".38"/><stop offset="1" stop-color="${C.accent}" stop-opacity="0"/></linearGradient></defs>
<style>
${font}
text{font:600 17px S,system-ui,sans-serif;fill:${C.muted}}
</style>
${panel(W, H)}
${grid}${months}
<path d="${line}L${x(weeks.length - 1)} ${B}L${L} ${B}Z" fill="url(#a)"/>
<path d="${line}" fill="none" stroke="${C.accent}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
<circle cx="${x(pi).toFixed(1)}" cy="${y(peak).toFixed(1)}" r="6" fill="${C.fg}"/>
<text x="${(x(pi) + 15).toFixed(1)}" y="${(y(peak) + 6).toFixed(1)}" style="fill:${C.fg}">${peak} in one week</text>
</svg>`);
console.log({ total, active, streak, peak, weeks: weeks.length });
