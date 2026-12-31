/**
 * Builds the footer artwork: the 51 Rainbow logo with the people sitting on it,
 * as one image, so nothing can drift out of place at any screen size.
 *
 *   node scripts/build-footer-logo.mjs
 *
 * To move someone, change their `at` below and run it again.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public");
const logoFile = path.join(publicDir, "new branding logo oct 2026", "logo-1.png");
const outputFile = path.join(publicDir, "home", "footer-logo-people.webp");

const BRAND_ORANGE = { r: 241, g: 88, b: 46 };

// All positions are in the logo file's own pixels (1792 x 337).
const LETTER_TOP = 34;
const BASELINE = 236;
const CANVAS = { left: 0, top: -84, right: 1792, bottom: 322 };
// Output pixels per logo pixel: sharp on a 2x screen at the footer's widest size.
const SCALE = 2400 / (CANVAS.right - CANVAS.left);

// anchor: the point in the photo that rests on the logo (seat or sole).
// at: where that point goes on the logo. scale: evens out the size of the people.
const people = [
  // Woman in yellow, sitting on the "5".
  { file: "footer-4.webp", anchor: [290, 768], at: [112, LETTER_TOP], scale: 0.16 },
  // Man in red, sitting on the tip of the "A".
  { file: "footer-3.webp", anchor: [290, 784], at: [692, LETTER_TOP], scale: 0.165 },
  // Couple, sitting on the "B".
  { file: "footer-1.webp", anchor: [485, 676], at: [1136, LETTER_TOP + 2], scale: 0.203 },
  // Woman in lilac, standing between the "O" and the "W".
  { file: "footer-2.webp", anchor: [430, 1296], at: [1456, BASELINE], scale: 0.165 },
];

const width = Math.round((CANVAS.right - CANVAS.left) * SCALE);
const height = Math.round((CANVAS.bottom - CANVAS.top) * SCALE);
const toCanvas = ([x, y]) => [(x - CANVAS.left) * SCALE, (y - CANVAS.top) * SCALE];

const emptyMask = () =>
  sharp({ create: { width, height, channels: 3, background: "#000" } });

/** A full-canvas layer of one colour, with `mask` (raw, one channel) as its alpha. */
const solidLayer = (colour, mask) =>
  sharp({ create: { width, height, channels: 3, background: colour } })
    .joinChannel(mask, { raw: { width, height, channels: 1 } })
    .png()
    .toBuffer();

/** The logo's shape, enlarged with its edges tightened so it stays crisp. */
async function buildLogoMask() {
  const { width: logoWidth, height: logoHeight } = await sharp(logoFile).metadata();
  const shape = await sharp(logoFile)
    .extractChannel("alpha")
    .resize(Math.round(logoWidth * SCALE), Math.round(logoHeight * SCALE), { kernel: "lanczos3" })
    .linear(1.8, -102)
    .png()
    .toBuffer({ resolveWithObject: true });
  const [left, top] = toCanvas([0, 0]).map(Math.round);
  const visible = await sharp(shape.data)
    .extract({ left: 0, top: 0, width: shape.info.width, height: Math.min(shape.info.height, height - top) })
    .toBuffer();
  return emptyMask()
    .composite([{ input: visible, left, top }])
    .extractChannel(0)
    .raw()
    .toBuffer();
}

async function placePerson({ file, anchor, at, scale }) {
  const source = path.join(publicDir, "home", file);
  const meta = await sharp(source).metadata();
  const ratio = scale * SCALE;
  const input = await sharp(source)
    .resize(Math.round(meta.width * ratio), Math.round(meta.height * ratio))
    .png()
    .toBuffer();
  const trimmed = await sharp(input).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true });
  const [x, y] = toCanvas(at);
  const left = Math.round(x - anchor[0] * ratio) - trimmed.info.trimOffsetLeft;
  const top = Math.round(y - anchor[1] * ratio) - trimmed.info.trimOffsetTop;
  if (left < 0 || top < 0 || left + trimmed.info.width > width || top + trimmed.info.height > height) {
    throw new Error(`${file} does not fit on the canvas (left ${left}, top ${top})`);
  }
  return { input: trimmed.data, left, top };
}

/** Soft shadow of the people, only where it falls on the letters. */
async function buildShadow(figures, logoMask) {
  const offset = Math.round(5 * SCALE);
  const flat = await Promise.all(
    figures.map(async ({ input, left, top }) => ({
      input: await sharp(await sharp(input).extractChannel("alpha").toBuffer()).toColourspace("srgb").png().toBuffer(),
      left: left + offset,
      top: top + offset,
      blend: "lighten",
    })),
  );
  const combined = await emptyMask().composite(flat).png().toBuffer();
  const mask = await sharp(combined).blur(5 * SCALE).extractChannel(0).raw().toBuffer();
  for (let i = 0; i < mask.length; i += 1) mask[i] = (mask[i] * logoMask[i] * 0.34) / 255;
  return solidLayer("#5a1a06", mask);
}

const [logoMask, figures] = await Promise.all([
  buildLogoMask(),
  Promise.all(people.map(placePerson)),
]);
const [logo, shadow] = await Promise.all([
  solidLayer(BRAND_ORANGE, logoMask),
  buildShadow(figures, logoMask),
]);

const result = await sharp({
  create: { width, height, channels: 4, background: { ...BRAND_ORANGE, alpha: 0 } },
})
  .composite([{ input: logo }, { input: shadow }, ...figures])
  .webp({ quality: 92, alphaQuality: 100, smartSubsample: true, effort: 6 })
  .toFile(outputFile);

console.log(`footer-logo-people.webp ${result.width}x${result.height}, ${Math.round(result.size / 1024)} KB`);
