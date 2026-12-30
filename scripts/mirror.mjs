// Makes the homepage's hero photo: the stylist beside the mirror, whole, with only the glass cut open so the
// salon video shows in it. Runs as part of `npm run photos`; it needs the full-size original in src/assets/COL.
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ASSETS = fileURLToPath(new URL("../src/assets/", import.meta.url));
const AREA = { left: 420, top: 0, width: 6588, height: 4672 }; // leaves out the second mirror at the far left
const W = 3294, H = 2336; // worked on at half size
// The edge of the glass, traced by hand in pixels of the photo: along the frame, round the bottles, up the stylist's arm
const GLASS = [
  [3865, 266], [7039, 34], [7039, 4341], [6489, 4298], [6486, 3541], [6251, 3535], [6236, 3569], [6127, 3566],
  [6096, 3591], [6096, 4267], [5553, 4224], [5580, 3878], [5550, 3866], [5284, 3866], [5222, 3887], [5213, 4110],
  [5203, 4076], [5163, 4070], [5123, 4110], [5083, 4073], [4938, 4073], [4922, 4122], [4805, 4122], [4805, 3930],
  [4783, 3872], [4678, 3872], [4660, 3903], [4536, 3903], [4517, 3930], [4521, 3600], [4576, 3575], [4592, 3541],
  [4551, 3489], [4459, 3436], [4366, 3402], [4242, 3399], [4113, 3408], [4097, 3461], [4057, 3436], [4011, 3418],
  [4032, 3306], [4035, 3090], [4023, 2843], [3998, 2657], [3952, 2487], [3890, 2367], [3819, 2280], [3831, 1730],
  [3850, 927],
];
const edge = GLASS.map(([x, y]) => `${(x - AREA.left) / 2} ${y / 2}`).join("L");
const alpha = await sharp(Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#fff"/><path d="M${edge}Z" fill="#000"/></svg>`,
)).blur(2.5).extractChannel(0).raw().toBuffer(); // as soft as the photo is there

// Lift the face, then bring everything down evenly so the headline reads; dimming greys the colour, so put it back
const dimmed = await sharp(`${ASSETS}COL/AMP0099.jpg`).extract(AREA).resize(W, H).removeAlpha().gamma(1, 1.4).linear(0.665, 0).png().toBuffer();
const rgb = await sharp(dimmed).modulate({ saturation: 1.35 }).raw().toBuffer();
const out = Buffer.alloc(W * H * 4);
for (let i = 0; i < W * H; i++) {
  rgb.copy(out, i * 4, i * 3, i * 3 + 3);
  out[i * 4 + 3] = alpha[i];
}
await Promise.all([["hero-mirror.webp", 2600], ["hero-mirror-1300.webp", 1300]].map(([name, width]) =>
  sharp(out, { raw: { width: W, height: H, channels: 4 } }).resize(width).webp({ quality: 80, alphaQuality: 90, effort: 6 }).toFile(`${ASSETS}img/${name}`)));
console.log("hero mirror written");
