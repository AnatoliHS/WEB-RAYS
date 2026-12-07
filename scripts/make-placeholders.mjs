// Regenerates the placeholder images (logo, touch icon) from site.json's name.
// Run once per new site with `npm run placeholders`, then swap in real images when you have them.
import sharp from "sharp";
import { readFileSync } from "node:fs";
const site = JSON.parse(readFileSync(new URL("../src/_data/site.json", import.meta.url)));
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const card = (w, h, text, size) => Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#0e0d0c"/>` +
  `<text x="50%" y="52%" text-anchor="middle" dominant-baseline="middle" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="${size}" fill="#f5f0e8">${esc(text)}</text></svg>`);
const out = [
  ["src/static/logo.png", 512, 512, site.name.split(" ")[0], 64],
  ["src/static/apple-touch-icon.png", 180, 180, site.name.slice(0, 1), 110],
];
for (const [file, w, h, text, size] of out) {
  await sharp(card(w, h, text, size)).toFile(file);
  console.log("wrote", file);
}
