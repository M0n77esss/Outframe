/**
 * Genera las imágenes de PRUEBA de cada producto del seed en public/productos/:
 *   {slug}-1.webp  producto sobre blanco (vista principal)
 *   {slug}-2.webp  producto ampliado sobre el degradado de marca con el globo (segunda foto / hover)
 * Uso: npm run seed:images (npx tsx scripts/products/build-images.mts)
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { SEED_PRODUCTS } from "../../db/seed-data";
import { productArt } from "./art.mts";

const ROOT = path.resolve(import.meta.dirname, "../..");
const OUT = path.join(ROOT, "public/productos");
const W = 1000;
const H = 1250;
const GLOBE = path.join(ROOT, "public/brand/textura/globo-linea-blanco.webp");

fs.mkdirSync(OUT, { recursive: true });

const isSneaker = (k: string) => k.startsWith("sneaker");
const isPerfume = (k: string) => k.startsWith("perfume");

function frame(
  inner: string,
  opts: { scale: number; rotate: number; dy: number; shadow: boolean },
) {
  const s = opts.scale;
  const tx = W / 2 - 300 * s;
  const ty = H / 2 - 300 * s + opts.dy;
  const shadow = opts.shadow
    ? `<ellipse cx="${W / 2}" cy="${H / 2 + 270 * s + opts.dy}" rx="${250 * s}" ry="${26 * s}" fill="#0B0E11" opacity=".16" filter="url(#blur)"/>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <defs><filter id="blur" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="${14 * s}"/></filter></defs>
    ${shadow}
    <g transform="translate(${tx} ${ty}) scale(${s}) rotate(${opts.rotate} 300 300)">${inner}</g>
  </svg>`;
}

const gradientBg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#005B97"/><stop offset=".3" stop-color="#057CC2"/>
    <stop offset=".6" stop-color="#209DD7"/><stop offset=".85" stop-color="#7EC1E7"/>
    <stop offset="1" stop-color="#C2DCF2"/></linearGradient></defs>
  <rect width="100%" height="100%" fill="url(#g)"/></svg>`);

const nieblaBg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <rect width="100%" height="100%" fill="#C2DCF2"/></svg>`);

const globe = await sharp(GLOBE).resize({ width: 900 }).ensureAlpha(0.3).png().toBuffer();
const globeFaint = await sharp(globe)
  .composite([
    {
      input: Buffer.from([255, 255, 255, 90]),
      raw: { width: 1, height: 1, channels: 4 },
      tile: true,
      blend: "dest-in",
    },
  ])
  .png()
  .toBuffer();

for (const p of SEED_PRODUCTS) {
  const art = productArt(p.art.kind, p.art);
  const k = p.art.kind;
  const mainScale = isSneaker(k) ? 1.45 : isPerfume(k) ? 1.15 : 1.2;

  // 1 · Sobre blanco
  const front = frame(art, {
    scale: mainScale,
    rotate: 0,
    dy: isSneaker(k) ? -40 : 0,
    shadow: true,
  });
  await sharp({ create: { width: W, height: H, channels: 3, background: "#F7F9FB" } })
    .composite([{ input: Buffer.from(front) }])
    .webp({ quality: 82 })
    .toFile(path.join(OUT, `${p.slug}-1.webp`));

  // 2 · Ampliado sobre degradado (perfumes y sneakers) o niebla (ropa), con el globo detrás
  const back = frame(art, {
    scale: mainScale * 1.18,
    rotate: isSneaker(k) ? -14 : isPerfume(k) ? 8 : -6,
    dy: 30,
    shadow: false,
  });
  await sharp(isSneaker(k) || isPerfume(k) ? gradientBg : nieblaBg)
    .composite([{ input: globeFaint, left: 50, top: 300 }, { input: Buffer.from(back) }])
    .webp({ quality: 80 })
    .toFile(path.join(OUT, `${p.slug}-2.webp`));

  process.stdout.write(".");
}
console.log(`\n${SEED_PRODUCTS.length * 2} imágenes en public/productos`);
