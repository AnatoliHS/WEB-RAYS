// Cuts the clippers out of their photo for the homepage's "Cut colour styling & care." section.
// Runs as part of `npm run photos`; like photos.mjs it needs the full-size original in src/assets/COL.
// The outline is traced by hand, in pixels of the AREA below. A third value of 1 marks a sharp corner.
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const IMG = fileURLToPath(new URL("../src/assets/", import.meta.url));
const AREA = { left: 1500, top: 200, width: 2600, height: 2900 };
const CROP = { left: 130, top: 40, width: 2310, height: 2752 };
const OUTLINE = [
  [1750, 178, 1], [1756, 140], [1766, 103], [1779, 90], [1805, 87], [1900, 84], [2040, 81], [2180, 75],
  [2320, 70], [2368, 69], [2380, 64], [2404, 63], [2416, 76], [2417, 119], [2411, 210], [2414, 300],
  [2408, 400], [2396, 483], [2386, 546], [2381, 630], [2362, 700], [2327, 749], [2299, 784], [2268, 824, 1],
  [2225, 829], [2160, 835], [2113, 831, 1], [2099, 793, 1], [2057, 824], [2033, 875], [2008, 928], [1961, 1016],
  [1888, 1110], [1794, 1224], [1699, 1325], [1611, 1426], [1510, 1527], [1409, 1642], [1308, 1763], [1214, 1891],
  [1126, 2019], [1039, 2154], [951, 2288], [854, 2434], [808, 2514], [766, 2588], [722, 2665], [682, 2738],
  [648, 2768], [587, 2770], [497, 2749], [406, 2719], [327, 2668], [247, 2600], [191, 2532], [156, 2482],
  [152, 2459], [163, 2408], [214, 2283], [260, 2170], [296, 2096], [362, 1943], [424, 1790], [498, 1626],
  [566, 1490], [645, 1343], [717, 1219], [761, 1125], [798, 1062], [849, 985], [900, 912], [944, 846],
  [996, 773], [1047, 699], [1091, 644], [1142, 593], [1194, 538], [1245, 487], [1304, 432], [1366, 388],
  [1436, 347], [1509, 303], [1574, 271], [1622, 244], [1650, 212], [1676, 184], [1700, 177],
];
const { width: W, height: H } = AREA;

// Even out the hand: ease each point towards its neighbours, leaving corners alone
let points = OUTLINE;
for (let pass = 0; pass < 3; pass++) {
  points = points.map((p, i) => {
    const a = points.at(i - 1), b = points[(i + 1) % points.length];
    if (p[2] || a[2] || b[2]) return p;
    const dx = (a[0] + b[0]) / 2 - p[0], dy = (a[1] + b[1]) / 2 - p[1];
    return Math.hypot(dx, dy) > 14 ? p : [p[0] + dx * 0.4, p[1] + dy * 0.4];
  });
}
// ... and join them with smooth curves
const at = (i) => points[(i + points.length) % points.length];
const curves = points.map((a, i) => {
  const b = at(i + 1), before = a[2] ? a : at(i - 1), after = b[2] ? b : at(i + 2);
  const c1 = a[2] ? a : [a[0] + (b[0] - before[0]) / 6, a[1] + (b[1] - before[1]) / 6];
  const c2 = b[2] ? b : [b[0] - (after[0] - a[0]) / 6, b[1] - (after[1] - a[1]) / 6];
  return `C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${b[0]} ${b[1]}`;
});
const path = `M${points[0][0]} ${points[0][1]}${curves.join("")}Z`;

// The outline as a mask, moved in by `inset` pixels and softened
const mask = (inset, soft) => sharp(Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%"/><path d="${path}" fill="#fff" stroke="#000" stroke-width="${inset * 2}"/></svg>`,
)).blur(soft).extractChannel(0).raw().toBuffer();

const rgb = await sharp(`${IMG}COL/AMP0124.jpg`).extract(AREA).removeAlpha().raw().toBuffer();
const alpha = await mask(3, 2.2); // as soft as the photo's own focus
const core = await mask(9, 1); // well inside the edge, clear of any background

// Carry the core's colour out over the rim, so no background colour is left along the edge
const inner = Buffer.alloc(W * H * 3);
for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) inner[i * 3 + c] = rgb[i * 3 + c] * core[i] / 255;
const spread = await sharp(inner, { raw: { width: W, height: H, channels: 3 } }).blur(5).raw().toBuffer();
const weight = await sharp(core, { raw: { width: W, height: H, channels: 1 } }).blur(5).extractChannel(0).raw().toBuffer();
const out = Buffer.alloc(W * H * 4);
for (let i = 0; i < W * H; i++) {
  const k = core[i] / 255;
  for (let c = 0; c < 3; c++) {
    const rim = weight[i] > 6 ? Math.min(255, spread[i * 3 + c] * 255 / weight[i]) : rgb[i * 3 + c];
    out[i * 4 + c] = rgb[i * 3 + c] * k + rim * (1 - k);
  }
  out[i * 4 + 3] = alpha[i];
}
await sharp(out, { raw: { width: W, height: H, channels: 4 } })
  .extract(CROP).resize(1400).webp({ quality: 84, alphaQuality: 100, effort: 6 }).toFile(`${IMG}img/clippers.webp`);
console.log("clippers cut out");
