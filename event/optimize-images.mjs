import sharp from 'sharp';
import { readFileSync, mkdirSync, statSync } from 'node:fs';
const sources = JSON.parse(readFileSync('image-sources.json', 'utf8'));
mkdirSync('assets/workshop', { recursive: true });
let total = 0;
for (const { name, path } of sources) {
  for (const width of [480, 960, 1440]) {
    const output = `assets/workshop/${name}-${width}.webp`;
    await sharp(path).resize({ width, withoutEnlargement: true }).webp({ quality: 78, effort: 5 }).toFile(output);
    total += statSync(output).size;
  }
}
console.log(`Saved ${sources.length * 3} responsive WebP assets; ${(total / 1024).toFixed(0)} KiB combined.`);
