// Builds crisp, pre-sized card images for on-table display.
// Big detailed art downscaled ~10x by the browser turns to mush; a lanczos
// downsample plus a light unsharp mask keeps line work readable at card size.
import sharp from "sharp";
import { readdir, mkdir } from "node:fs/promises";
import path from "node:path";

const SRC = "public/cards";
const OUT = "public/cards-hd";
const WIDTH = 300; // ~2x the largest on-screen card width

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else if (entry.name.endsWith(".png")) files.push(full);
  }
  return files;
}

for (const file of await walk(SRC)) {
  const rel = path.relative(SRC, file);
  const out = path.join(OUT, rel.replace(/\.png$/, ".webp"));
  await mkdir(path.dirname(out), { recursive: true });
  const meta = await sharp(file).metadata();
  const height = Math.round((WIDTH * meta.height) / meta.width);
  await sharp(file)
    .resize(WIDTH, height, { kernel: "lanczos3" })
    .sharpen({ sigma: 0.6, m1: 0.8, m2: 1.6 })
    .webp({ quality: 92, alphaQuality: 100, smartSubsample: true })
    .toFile(out);
}
console.log("done");
