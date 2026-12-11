import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = process.cwd();
const OUT = resolve(ROOT, "www");

const INCLUDE = [
  "index.html",
  "manifest.json",
  "sw.js",
  "privacy.html",
  "assets",
  "components",
  "core",
  "css",
  "pages",
  "services",
  "vendor"
];

if (existsSync(OUT)) {
  rmSync(OUT, { recursive: true, force: true });
}

mkdirSync(OUT, { recursive: true });

for (const item of INCLUDE) {
  const src = resolve(ROOT, item);
  if (!existsSync(src)) continue;
  cpSync(src, resolve(OUT, item), { recursive: true });
}

console.log("✔ Pasta www/ gerada com sucesso apenas com os arquivos do app.");
