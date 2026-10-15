// Genera el sistema de logos de Outspace a partir de referencias/OUTSPACE.pdf.
//
// El PDF original no es vectorial: cada elemento (globo, figura, figura + nombre) es una
// imagen de ~1000 px con una máscara de recorte nítida. Este script:
//   1. Vectoriza las máscaras con potrace → SVG reales, en negro, blanco, azul y degradado.
//   2. Exporta las versiones con la textura original (grano, difuminado) como WebP transparente.
//   3. Escribe components/brand/logo-data.ts con las proporciones de cada forma.
//
// Uso: npm run brand:logos
import fs from "node:fs";
import path from "node:path";
import * as mupdf from "mupdf";
import potrace from "potrace";
import sharp from "sharp";
import { optimize } from "svgo";

const ROOT = path.resolve(import.meta.dirname, "../..");
const PDF = path.join(ROOT, "referencias/OUTSPACE.pdf");
const OUT_SVG = path.join(ROOT, "public/brand");
const OUT_TEXTURE = path.join(ROOT, "public/brand/textura");
const OUT_DATA = path.join(ROOT, "components/brand/logo-data.ts");

/** Escala del trazado: las máscaras se amplían ×2 antes de vectorizar para suavizar curvas. */
const UPSCALE = 2;

const BRAND = {
  negro: "#000000",
  blanco: "#FFFFFF",
  azul: "#209DD7",
};
const GRADIENT_STOPS = [
  ["0", "#005B97"],
  ["0.3", "#057CC2"],
  ["0.6", "#209DD7"],
  ["0.85", "#7EC1E7"],
  ["1", "#C2DCF2"],
];

/**
 * Formas vectoriales. `page` es la página del PDF (1-based) y `masks` los ids de máscara
 * que componen la forma (con la posición que tienen en esa página).
 */
const SHAPES = {
  "logo-completo": { page: 9, masks: null, label: "Logo completo: figura, nombre y globo" },
  "figura-globo": { page: 7, masks: null, label: "Figura saltando sobre el globo" },
  "figura-nombre": { page: 10, masks: null, label: "Figura con el nombre OUTSPACE" },
  figura: { page: 7, masks: ["mask_6"], label: "Figura saltando" },
  globo: { page: 5, masks: null, label: "Globo terráqueo con retícula" },
};

/**
 * Versiones con textura original (raster). Nombre → página.
 * Las páginas 2, 4, 6 y 12 (sobre degradado) usan la misma textura que 1, 3, 5 y 11; solo cambia
 * el fondo, que en la web se pinta con CSS. La 10 es la misma forma sin textura (ya está en SVG).
 */
const TEXTURES = {
  "completo-negro": 1,
  "figura-globo-negro": 3,
  "globo-negro": 5,
  "figura-globo-blanco": 7,
  "globo-linea-blanco": 8,
  "completo-blanco": 9,
  "figura-nombre-negro": 11,
  "figura-blanco-azul": 13,
  "figura-azul": 14,
  "figura-blanco": 15,
};

// ---------------------------------------------------------------------------

function pageSvg(doc, pageIndex) {
  const page = doc.loadPage(pageIndex);
  const buffer = new mupdf.Buffer();
  const writer = new mupdf.DocumentWriter(buffer, "svg", "text=path,no-reuse-images");
  const device = writer.beginPage(page.getBounds());
  page.run(device, mupdf.Matrix.identity);
  writer.endPage();
  writer.close();
  return buffer.asString();
}

/** Devuelve los elementos enmascarados de una página: { id, matrix, mask, content }. */
function pageElements(svg) {
  const masks = new Map();
  const maskRe =
    /<mask id="([^"]+)">\s*<g transform="matrix\(([^)]+)\)">\s*<image id="[^"]+" width="\d+" height="\d+" xlink:href="data:image\/png;base64,([^"]+)"/g;
  for (const m of svg.matchAll(maskRe)) {
    masks.set(m[1], {
      matrix: m[2].split(",").map(Number),
      data: Buffer.from(m[3].replace(/\s+/g, ""), "base64"),
    });
  }
  const elements = [];
  const useRe =
    /<g mask="url\(#([^)]+)\)">\s*<g transform="matrix\(([^)]+)\)">\s*<image id="[^"]+" width="\d+" height="\d+" xlink:href="data:image\/png;base64,([^"]+)"/g;
  for (const m of svg.matchAll(useRe)) {
    const mask = masks.get(m[1]);
    if (!mask) continue;
    elements.push({
      id: m[1],
      matrix: m[2].split(",").map(Number),
      mask: mask.data,
      content: Buffer.from(m[3].replace(/\s+/g, ""), "base64"),
    });
  }
  return elements;
}

function trace(buffer) {
  return new Promise((resolve, reject) => {
    const tracer = new potrace.Potrace({
      threshold: 128,
      blackOnWhite: false,
      turdSize: 6,
      alphaMax: 1,
      optCurve: true,
      optTolerance: 0.3,
    });
    tracer.loadImage(buffer, (err) => {
      if (err) return reject(err);
      const tag = tracer.getPathTag("#000");
      const d = /\sd="([^"]+)"/.exec(tag)?.[1];
      if (!d) return reject(new Error("potrace no devolvió trazado"));
      resolve(d);
    });
  });
}

/** Caja de los píxeles visibles de la máscara, en coordenadas de la página (pt). */
async function maskBounds(mask, [a, , , dd, e, f]) {
  const { data, info } = await sharp(mask)
    .extractChannel(0)
    .raw()
    .toBuffer({ resolveWithObject: true });
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (data[y * info.width + x] > 127) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  return [e + x0 * a, f + y0 * dd, e + (x1 + 1) * a, f + (y1 + 1) * dd];
}

function unionBounds(list) {
  return list.reduce((acc, b) => [
    Math.min(acc[0], b[0]),
    Math.min(acc[1], b[1]),
    Math.max(acc[2], b[2]),
    Math.max(acc[3], b[3]),
  ]);
}

function svgDocument({ viewBox, groups, fill, title }) {
  const gradient =
    fill === "degradado"
      ? `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">${GRADIENT_STOPS.map(
          ([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`,
        ).join("")}</linearGradient></defs>`
      : "";
  const paint = fill === "degradado" ? "url(#g)" : BRAND[fill];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img"><title>${title}</title>${gradient}<g fill="${paint}">${groups}</g></svg>`;
}

function optimizeSvg(svg) {
  return optimize(svg, {
    multipass: true,
    floatPrecision: 2,
    plugins: [
      {
        name: "preset-default",
        params: { overrides: { removeUnknownsAndDefaults: { keepRoleAttr: true } } },
      },
    ],
  }).data;
}

async function buildShapes(doc) {
  fs.mkdirSync(OUT_SVG, { recursive: true });
  const data = {};
  for (const [name, shape] of Object.entries(SHAPES)) {
    const elements = pageElements(pageSvg(doc, shape.page - 1)).filter(
      (el) => !shape.masks || shape.masks.includes(el.id),
    );
    const bounds = [];
    const groups = [];
    for (const el of elements) {
      const [a, , , dd, e, f] = el.matrix;
      const meta = await sharp(el.mask).metadata();
      const big = await sharp(el.mask)
        .extractChannel(0)
        .resize(meta.width * UPSCALE, meta.height * UPSCALE, { kernel: "lanczos3" })
        .png()
        .toBuffer();
      const d = await trace(big);
      bounds.push(await maskBounds(el.mask, el.matrix));
      groups.push(
        `<path transform="matrix(${a / UPSCALE} 0 0 ${dd / UPSCALE} ${e} ${f})" d="${d}"/>`,
      );
    }
    const [x0, y0, x1, y1] = unionBounds(bounds);
    const pad = 0.5;
    const vb = [x0 - pad, y0 - pad, x1 - x0 + pad * 2, y1 - y0 + pad * 2].map((n) => +n.toFixed(2));
    const viewBox = vb.join(" ");
    for (const fill of ["negro", "blanco", "azul", "degradado"]) {
      const svg = optimizeSvg(
        svgDocument({ viewBox, groups: groups.join(""), fill, title: `Outspace · ${shape.label}` }),
      );
      const file = path.join(OUT_SVG, `${name}-${fill}.svg`);
      fs.writeFileSync(file, svg);
      console.log(`${path.relative(ROOT, file)}  ${(svg.length / 1024).toFixed(1)} KB`);
    }
    data[name] = { label: shape.label, width: vb[2], height: vb[3] };
  }
  return data;
}

async function buildTextures(doc) {
  fs.mkdirSync(OUT_TEXTURE, { recursive: true });
  const textures = {};
  const SCALE = 1 / 0.24; // resolución nativa de las imágenes del PDF (≈300 ppp)
  for (const [name, page] of Object.entries(TEXTURES)) {
    const elements = pageElements(pageSvg(doc, page - 1));
    const layers = [];
    for (const el of elements) {
      const [a, , , dd, e, f] = el.matrix;
      // Contenido RGB + máscara como canal alfa, intercalados a mano (joinChannel no es fiable aquí).
      const { data: rgb, info } = await sharp(el.content)
        .removeAlpha()
        .toColourspace("srgb")
        .raw()
        .toBuffer({ resolveWithObject: true });
      const alpha = await sharp(el.mask)
        .extractChannel(0)
        .resize(info.width, info.height)
        .raw()
        .toBuffer();
      const pixels = Buffer.alloc(info.width * info.height * 4);
      for (let p = 0; p < info.width * info.height; p++) {
        pixels[p * 4] = rgb[p * info.channels];
        pixels[p * 4 + 1] = rgb[p * info.channels + 1];
        pixels[p * 4 + 2] = rgb[p * info.channels + 2];
        pixels[p * 4 + 3] = alpha[p];
      }
      const rgba = await sharp(pixels, {
        raw: { width: info.width, height: info.height, channels: 4 },
      })
        .resize(Math.round(info.width * a * SCALE), Math.round(info.height * dd * SCALE))
        .png()
        .toBuffer();
      layers.push({ input: rgba, left: Math.round(e * SCALE), top: Math.round(f * SCALE) });
    }
    const minLeft = Math.min(...layers.map((l) => l.left));
    const minTop = Math.min(...layers.map((l) => l.top));
    const sizes = await Promise.all(layers.map((l) => sharp(l.input).metadata()));
    const width = Math.max(...layers.map((l, i) => l.left - minLeft + sizes[i].width));
    const height = Math.max(...layers.map((l, i) => l.top - minTop + sizes[i].height));
    const canvas = await sharp({
      create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
    })
      .composite(
        layers.map((l) => ({ input: l.input, left: l.left - minLeft, top: l.top - minTop })),
      )
      .png()
      .toBuffer();
    const file = path.join(OUT_TEXTURE, `${name}.webp`);
    const info = await sharp(canvas)
      .trim({ threshold: 0 })
      .webp({ quality: 88, alphaQuality: 100 })
      .toFile(file);
    console.log(
      `${path.relative(ROOT, file)}  ${info.width}x${info.height}  ${(info.size / 1024).toFixed(0)} KB`,
    );
    textures[name] = { width: info.width, height: info.height };
  }
  return textures;
}

function writeData(shapes, textures) {
  const entries = (obj) =>
    Object.entries(obj)
      .map(
        ([k, v]) =>
          `  "${k}": { ${v.label ? `label: ${JSON.stringify(v.label)}, ` : ""}width: ${v.width}, height: ${v.height} },`,
      )
      .join("\n");
  const ts = `// Archivo generado por scripts/brand/build-logos.mjs. No lo edites a mano.

/** Formas vectoriales en public/brand/{forma}-{negro|blanco|azul|degradado}.svg (medidas en pt). */
export const LOGO_SHAPES = {
${entries(shapes)}
} as const;

export type LogoShape = keyof typeof LOGO_SHAPES;

/** Versiones con la textura original (grano, difuminado) en public/brand/textura/{nombre}.webp (px). */
export const LOGO_TEXTURES = {
${entries(textures)}
} as const;

export type LogoTexture = keyof typeof LOGO_TEXTURES;
`;
  fs.mkdirSync(path.dirname(OUT_DATA), { recursive: true });
  fs.writeFileSync(OUT_DATA, ts);
  console.log(path.relative(ROOT, OUT_DATA));
}

const doc = mupdf.Document.openDocument(fs.readFileSync(PDF), "application/pdf");
/**
 * "Spray": figura + nombre en azul, ya desenfocada (efecto grafiti de FRZN). Pre-renderizado para
 * no usar filter: blur() en vivo, que en móvil es caro de pintar.
 */
async function buildSpray(textures) {
  const svg = fs.readFileSync(path.join(OUT_SVG, "figura-nombre-azul.svg"));
  // Está desenfocado: a 380 px se ve igual que a 1000 px y pesa pocos KB (es el LCP del hero).
  const width = 380;
  const pad = 34;
  const base = await sharp(svg, { density: 300 }).resize({ width }).png().toBuffer();
  const file = path.join(OUT_TEXTURE, "spray-azul.webp");
  const info = await sharp(base)
    .extend({
      top: pad,
      bottom: pad,
      left: pad,
      right: pad,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .blur(9)
    .webp({ quality: 80, alphaQuality: 70 })
    .toFile(file);
  console.log(
    `${path.relative(ROOT, file)}  ${info.width}x${info.height}  ${(info.size / 1024).toFixed(0)} KB`,
  );
  textures["spray-azul"] = { width: info.width, height: info.height };
}

const shapes = await buildShapes(doc);
const textures = await buildTextures(doc);
await buildSpray(textures);
writeData(shapes, textures);
