import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const FONTS_DIR = resolve(process.cwd(), "assets/fonts");
const CSS_URL =
  "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@500;600;700;800&display=swap";

mkdirSync(FONTS_DIR, { recursive: true });

const res = await fetch(CSS_URL, {
  headers: {
    "User-Agent":
      "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36"
  }
});

if (!res.ok) {
  throw new Error(`Falha ao baixar CSS de fontes: ${res.status}`);
}

let css = await res.text();
const urls = [...new Set([...css.matchAll(/url\((https:\/\/[^)]+)\)/g)].map(m => m[1]))];

let idx = 0;
for (const url of urls) {
  idx += 1;
  const ext = url.includes(".woff2") ? "woff2" : "woff";
  const filename = `font-${idx}.${ext}`;
  const fontRes = await fetch(url);
  if (!fontRes.ok) continue;
  const buf = Buffer.from(await fontRes.arrayBuffer());
  writeFileSync(resolve(FONTS_DIR, filename), buf);
  css = css.replaceAll(url, `./${filename}`);
}

writeFileSync(resolve(FONTS_DIR, "fonts.css"), css, "utf8");
console.log(`✔ ${idx} arquivos de fonte salvos em assets/fonts/`);
