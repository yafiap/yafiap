export const C = { bg: "#0d1117", line: "#30363d", fg: "#f0f6fc", muted: "#8b949e", accent: "#e8a93f" };

// README images can't load web fonts, so inline one. Google returns only the glyphs we ask for.
export async function fontFace(name, family, weight, text) {
  const url = `https://fonts.googleapis.com/css2?family=${family}:wght@${weight}&text=${encodeURIComponent([...new Set(text)].sort().join(""))}`;
  const css = await (await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 Chrome/130.0 Safari/537.36" } })).text();
  const src = css.match(/url\((https:[^)]+)\)/)?.[1];
  if (!src) throw new Error(`No font file for ${family}`);
  const data = Buffer.from(await (await fetch(src)).arrayBuffer()).toString("base64");
  return `@font-face{font-family:${name};src:url(data:font/woff2;base64,${data})}`;
}
