// Cuts the site's photos from the full-size originals: `npm run photos`.
// Originals live in src/assets/COL (colour), src/assets/BW (black and white) and, for the salon's phone
// photos, loose in src/assets. They are too big for git
// and are never copied to the site; only the crops written to src/assets/img/ (and the social image) are.
// Each line: [output, original, aspect ratio, output width, centre x, centre y, zoom, options]
// Centre is 0-1 across the original; zoom 1 is the largest crop of that shape that fits.
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const SRC = fileURLToPath(new URL("../src/", import.meta.url));
const BUBBLE = [1, 640];
const thumb = (name) => name.replace(/\.webp$/, "-thumb.webp");

const PHOTOS = [
  // Hero: darkened so the white headline reads over the pale walls
  ["hero-stylist.webp", "BW/AMP0099", 1.3, 2000, 0.4, 0.5, 1, { darken: 0.58 }],
  ["hero-stylist-1000.webp", "BW/AMP0099", 1.3, 1000, 0.4, 0.5, 1, { darken: 0.58 }],
  // Homepage sections
  ["salon-stylist.webp", "COL/AMP0065-Portrait", 4 / 3, 1400, 0.6, 0.45, 1.25],
  ["salon-interior.webp", "COL/AMP0008", 4 / 3, 1000, 0.5, 0.5, 1],
  ["storefront.webp", "COL/AMP0244", 16 / 9, 2000, 0.47, 0.3, 1.06],
  ["studio/consultation.webp", "COL/AMP0099", 1, 1400, 0.36, 0.5, 1],
  ["studio/colour.webp", "COL/AMP0239", 1, 1400, 0.42, 0.62, 1.7],
  ["studio/care.webp", "COL/AMP0233", 1, 1400, 0.46, 0.5, 1],
  ["details/cape.webp", "COL/AMP0108", 0.8, 1000, 0.4, 0.5, 1],
  ["details/tools.webp", "COL/AMP0124", 1.25, 1500, 0.5, 0.5, 1],
  ["details/footrest.webp", "COL/AMP0178", 0.8, 1000, 0.4, 0.5, 1.15],
  ["words/cut.webp", "COL/AMP0115", 1.75, 900, 0.5, 0.45, 1.1],
  ["words/colour.webp", "IMG_0673.jpeg", 1.75, 900, 0.5, 0.36, 1.2],
  ["words/styling.webp", "COL/AMP0133", 1.75, 900, 0.4, 0.5, 1.1],
  // Service pages
  ["services/cut.webp", "COL/AMP0088", 1, 1400, 0.45, 0.5, 1],
  ["services/colour.webp", "IMG_0615.jpeg", 1, 1400, 0.5, 0.45, 1],
  ["services/styling.webp", "COL/AMP0141", 1, 1400, 0.46, 0.5, 1],
  ["services/treatments.webp", "COL/AMP0238", 1, 1400, 0.5, 0.5, 1.1],
  // Circles in the Services section
  ["bubbles/cut.webp", "COL/AMP0088", ...BUBBLE, 0.4, 0.5, 1],
  ["bubbles/mens-trim.webp", "COL/AMP0201", ...BUBBLE, 0.66, 0.5, 1],
  ["bubbles/scissor-over-comb.webp", "COL/AMP0216", ...BUBBLE, 0.45, 0.5, 1],
  ["bubbles/scissors.webp", "COL/AMP0116", ...BUBBLE, 0.4, 0.4, 1.1],
  ["bubbles/colour.webp", "IMG_0638.jpeg", ...BUBBLE, 0.5, 0.45, 1.15],
  ["bubbles/honey.webp", "IMG_0674.jpeg", ...BUBBLE, 0.5, 0.6, 1.8],
  ["bubbles/stylist.webp", "COL/AMP0099", ...BUBBLE, 0.34, 0.45, 1.3],
  ["bubbles/warm-crop.webp", "IMG_0667.jpeg", ...BUBBLE, 0.46, 0.42, 1.7],
  ["bubbles/styling.webp", "COL/AMP0141", ...BUBBLE, 0.46, 0.5, 1],
  ["bubbles/round-brush.webp", "COL/AMP0133", ...BUBBLE, 0.4, 0.6, 1.1],
  ["bubbles/blow-dry.webp", "COL/AMP0128", ...BUBBLE, 0.35, 0.5, 1],
  ["bubbles/dryer.webp", "COL/AMP0139", ...BUBBLE, 0.45, 0.5, 1],
  ["bubbles/treatments.webp", "COL/AMP0238", ...BUBBLE, 0.5, 0.55, 1.2],
  ["bubbles/salon.webp", "COL/AMP0192", ...BUBBLE, 0.45, 0.5, 1],
  ["bubbles/glossy-bob.webp", "IMG_0628.jpeg", ...BUBBLE, 0.48, 0.5, 1.25],
  ["bubbles/station.webp", "COL/AMP0112", ...BUBBLE, 0.4, 0.4, 1.2],
  // ... and the small ones: tools, chair details, the print on the cape, and hair filling the circle like a colour chart
  ["bubbles/cape-print.webp", "COL/AMP0108", ...BUBBLE, 0.6, 0.51, 2.5],
  ["bubbles/red-comb.webp", "COL/AMP0116", ...BUBBLE, 0.86, 0.86, 2.9],
  ["bubbles/clipper.webp", "COL/AMP0124", ...BUBBLE, 0.35, 0.42, 2.1],
  ["bubbles/red-brush.webp", "COL/AMP0124", ...BUBBLE, 0.88, 0.35, 2.5],
  ["bubbles/copper-footrest.webp", "COL/AMP0178", ...BUBBLE, 0.43, 0.42, 2.8],
  ["bubbles/copper-armrest.webp", "COL/AMP0221", ...BUBBLE, 0.5, 0.4, 1.9],
  ["bubbles/colour-boxes.webp", "COL/AMP0239", ...BUBBLE, 0.44, 0.68, 2.6],
  ["bubbles/hair-honey.webp", "IMG_0673.jpeg", ...BUBBLE, 0.47, 0.42, 3.7],
  ["bubbles/hair-dark.webp", "COL/AMP0141", ...BUBBLE, 0.46, 0.62, 3],
  ["bubbles/hair-caramel.webp", "IMG_0616.jpeg", ...BUBBLE, 0.45, 0.42, 3],
  ["bubbles/hair-silver.webp", "IMG_0638.jpeg", ...BUBBLE, 0.46, 0.55, 3.2],
  // Lookbook: a landscape and an upright photo for each slide, plus thumbnails. No front-on client faces; side and back views are fine
  ...[
    ["silver-pastel", "IMG_0638.jpeg", "l", 0.5, 0.42],
    ["silver-pastel-upright", "IMG_0638.jpeg", "p", 0.5, 0.5],
    ["half-up-waves", "COL/AMP0141", "l", 0.5, 0.5],
    ["half-up-waves-upright", "COL/AMP0141", "p", 0.43, 0.5],
    ["fringe-trim", "BW/AMP0086", "l", 0.5, 0.5],
    ["fringe-trim-upright", "BW/AMP0088", "p", 0.42, 0.5],
    ["textured-crop", "IMG_0664.jpeg", "l", 0.5, 0.36],
    ["textured-crop-upright", "IMG_0664.jpeg", "p", 0.5, 0.45, 1.1],
    ["round-brush", "COL/AMP0133", "l", 0.5, 0.5],
    ["round-brush-upright", "COL/AMP0128", "p", 0.35, 0.5],
    ["highlighted-bob", "IMG_0616.jpeg", "l", 0.5, 0.385],
    ["highlighted-bob-upright", "IMG_0616.jpeg", "p", 0.43, 0.45, 1.1],
    ["honey-layers", "IMG_0673.jpeg", "l", 0.5, 0.39],
    ["honey-layers-upright", "IMG_0673.jpeg", "p", 0.48, 0.5, 1.05],
  ].flatMap(([name, src, shape, x, y, zoom = 1]) => {
    const [ratio, w] = shape === "l" ? [1.5, src.startsWith("IMG") ? 1800 : 2400] : [0.7, 1400];
    const file = `lookbook/${name}.webp`;
    return [[file, src, ratio, w, x, y, zoom], [thumb(file), src, ratio, shape === "l" ? 360 : 200, x, y, zoom]];
  }),
  // Social sharing images, 1200 × 630. These stay JPEG: not every app that shows link previews reads WebP
  ["share/cut.jpg", "COL/AMP0088", 1200 / 630, 1200, 0.5, 0.5, 1],
  ["share/colour.jpg", "IMG_0616.jpeg", 1200 / 630, 1200, 0.5, 0.385, 1],
  ["share/styling.jpg", "COL/AMP0141", 1200 / 630, 1200, 0.5, 0.45, 1],
  ["share/treatments.jpg", "COL/AMP0238", 1200 / 630, 1200, 0.5, 0.55, 1],
  ["../../static/og.jpg", "COL/AMP0056", 1200 / 630, 1200, 0.5, 0.42, 1],
];

const clamp = (n, max) => Math.round(Math.min(Math.max(n, 0), max));

const cut = async ([out, src, ratio, width, cx, cy, zoom, { darken } = {}]) => {
  const path = `${SRC}assets/${/\.\w+$/.test(src) ? src : `${src}.jpg`}`;
  const { width: W, height: H } = (await sharp(path).metadata()).autoOrient; // phone photos carry a rotation flag
  const img = sharp(path).autoOrient();
  const w = Math.round(Math.min(W, H * ratio) / zoom);
  const h = Math.min(H, Math.round(w / ratio));
  let crop = img
    .extract({ left: clamp(cx * W - w / 2, W - w), top: clamp(cy * H - h / 2, H - h), width: w, height: h })
    .resize(width, Math.round(width / ratio));
  if (darken) crop = crop.gamma(1, 1.4).linear(darken, 0); // lift the face, then bring everything down
  const file = `${SRC}assets/img/${out}`;
  mkdirSync(dirname(file), { recursive: true });
  await (out.endsWith(".webp") ? crop.webp({ quality: 74, effort: 5 }) : crop.jpeg({ quality: 78, mozjpeg: true })).toFile(file);
};

// A few at a time: each original is 33 megapixels
const queue = [...PHOTOS];
await Promise.all(Array.from({ length: 4 }, async () => {
  while (queue.length) await cut(queue.shift());
}));
console.log(`${PHOTOS.length} photos written`);
