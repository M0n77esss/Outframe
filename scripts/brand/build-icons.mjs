// Genera los iconos de la app a partir de public/brand/figura-blanco.svg:
//   app/icon.svg (favicon vectorial), app/favicon.ico (16/32/48) y app/apple-icon.png (180).
// Uso: npm run brand:icons (después de brand:logos)
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "../..");
const source = fs.readFileSync(path.join(ROOT, "public/brand/figura-blanco.svg"), "utf8");

const viewBox = /viewBox="([^"]+)"/
  .exec(source)?.[1]
  .split(/[\s,]+/)
  .map(Number);
const inner = /<svg[^>]*>([\s\S]*)<\/svg>/
  .exec(source)?.[1]
  .replace(/<title>[\s\S]*?<\/title>/, "");
if (!viewBox || !inner) throw new Error("No se pudo leer figura-blanco.svg");

/** Figura blanca centrada sobre un cuadrado negro, con margen interior. */
function squareIcon({ padding, radius }) {
  const [x, y, w, h] = viewBox;
  const side = Math.max(w, h) * (1 + padding * 2);
  const ox = x - (side - w) / 2;
  const oy = y - (side - h) / 2;
  const r = side * radius;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${ox} ${oy} ${side} ${side}"><rect x="${ox}" y="${oy}" width="${side}" height="${side}" rx="${r}" fill="#000"/>${inner}</svg>`;
}

const iconSvg = squareIcon({ padding: 0.08, radius: 0.18 });
fs.writeFileSync(path.join(ROOT, "app/icon.svg"), iconSvg);

const appleSvg = squareIcon({ padding: 0.16, radius: 0 });
await sharp(Buffer.from(appleSvg), { density: 600 })
  .resize(180, 180)
  .png()
  .toFile(path.join(ROOT, "app/apple-icon.png"));

// ICO con PNG incrustados (formato admitido por todos los navegadores actuales).
const sizes = [16, 32, 48];
const pngs = await Promise.all(
  sizes.map((s) => sharp(Buffer.from(iconSvg), { density: 600 }).resize(s, s).png().toBuffer()),
);
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = 6 + 16 * sizes.length;
const entries = pngs.map((png, i) => {
  const e = Buffer.alloc(16);
  e.writeUInt8(sizes[i] % 256, 0);
  e.writeUInt8(sizes[i] % 256, 1);
  e.writeUInt8(0, 2);
  e.writeUInt8(0, 3);
  e.writeUInt16LE(1, 4);
  e.writeUInt16LE(32, 6);
  e.writeUInt32LE(png.length, 8);
  e.writeUInt32LE(offset, 12);
  offset += png.length;
  return e;
});
fs.writeFileSync(path.join(ROOT, "app/favicon.ico"), Buffer.concat([header, ...entries, ...pngs]));

console.log("app/icon.svg, app/apple-icon.png, app/favicon.ico");
