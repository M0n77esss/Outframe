// Hoja de contacto de public/brand para revisar los logos generados.
// Uso: node scripts/brand/contact-sheet.mjs <salida.png> [filtro]
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const [out, filter = ""] = process.argv.slice(2);
const ROOT = path.resolve(import.meta.dirname, "../..");
const dirs = ["public/brand", "public/brand/textura"];
const files = dirs.flatMap((d) =>
  fs
    .readdirSync(path.join(ROOT, d))
    .filter((f) => /\.(svg|webp)$/.test(f) && f.includes(filter))
    .map((f) => path.join(ROOT, d, f)),
);

const CELL = 260;
const COLS = 5;
const rows = Math.ceil(files.length / COLS);
const tiles = [];
for (const [i, file] of files.entries()) {
  const dark = /blanco/.test(file);
  const bg = dark ? { r: 20, g: 20, b: 20, alpha: 1 } : { r: 235, g: 235, b: 235, alpha: 1 };
  const img = await sharp(file, { density: 300 })
    .resize(CELL - 20, CELL - 20, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  const tile = await sharp({ create: { width: CELL, height: CELL, channels: 4, background: bg } })
    .composite([{ input: img, left: 10, top: 10 }])
    .png()
    .toBuffer();
  tiles.push({ input: tile, left: (i % COLS) * CELL, top: Math.floor(i / COLS) * CELL });
  console.log(i, path.basename(file));
}
await sharp({
  create: { width: COLS * CELL, height: rows * CELL, channels: 4, background: "#808080" },
})
  .composite(tiles)
  .png()
  .toFile(out);
