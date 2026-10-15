/**
 * Ilustraciones vectoriales de producto para las imágenes de PRUEBA del catálogo.
 * Cada función devuelve el dibujo dentro de una caja de 600 × 600 (centrado).
 */
import type { ArtKind } from "../../db/seed-data";

type Colors = { main: string; accent: string; detail: string };

/** Sombra de volumen: brillo arriba-izquierda y sombra abajo-derecha. */
const volume = (id: string) => `
  <linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#fff" stop-opacity=".22"/>
    <stop offset=".45" stop-color="#fff" stop-opacity="0"/>
    <stop offset="1" stop-color="#000" stop-opacity=".28"/>
  </linearGradient>`;

function sneaker(kind: "alta" | "baja" | "runner", c: Colors) {
  const sole =
    kind === "runner"
      ? `<path fill="${c.detail}" d="M20 360 H572 Q596 360 596 388 V410 Q596 440 566 440 H52 Q14 440 16 400Z"/>
         <rect x="430" y="380" width="104" height="34" rx="17" fill="${c.accent}" opacity=".8"/>
         <path fill="#000" opacity=".12" d="M20 400 H596 V410 Q596 440 566 440 H52 Q14 440 16 400Z"/>`
      : `<path fill="${c.detail}" d="M26 380 H574 Q592 380 592 398 V410 Q592 432 570 432 H50 Q20 432 22 404Z"/>
         <path fill="#000" opacity=".14" d="M22 404 H592 V410 Q592 432 570 432 H50 Q20 432 22 404Z"/>`;
  const upperTop = kind === "runner" ? 362 : 382;
  const collar =
    kind === "alta"
      ? `<path fill="${c.accent}" d="M48 300 C34 240 44 170 70 130 L196 124 C206 164 236 196 280 210 L300 250 C230 270 150 290 60 330Z"/>
         <path fill="none" stroke="${c.detail}" stroke-width="6" stroke-linecap="round" opacity=".7" d="M78 140 L190 134"/>`
      : "";
  return `
  <defs>${volume("v")}</defs>
  <g>
    ${sole}
    <path fill="${c.main}" d="M38 ${upperTop} C32 330 52 300 92 286 L210 252 C244 210 282 190 326 190 L372 190 C388 228 420 252 466 268 L548 300 C586 316 598 346 594 ${upperTop} Z"/>
    ${collar}
    <path fill="#000" opacity=".1" d="M466 268 L548 300 C586 316 598 346 594 ${upperTop} L480 ${upperTop} C488 330 482 296 466 268Z"/>
    <path fill="${c.accent}" d="M112 352 C228 362 352 330 488 270 L498 290 C360 352 236 376 120 372Z"/>
    <path fill="${c.accent}" d="M38 ${upperTop} C32 330 52 300 92 286 L104 ${upperTop}Z"/>
    <path fill="none" stroke="${c.detail}" stroke-width="7" stroke-linecap="round" d="M340 206 L364 222 M356 196 L380 212 M372 188 L396 204 M318 216 L342 232"/>
    <path fill="url(#v)" d="M38 ${upperTop} C32 330 52 300 92 286 L210 252 C244 210 282 190 326 190 L372 190 C388 228 420 252 466 268 L548 300 C586 316 598 346 594 ${upperTop} Z"/>
    ${OUTLINE(`M38 ${upperTop} C32 330 52 300 92 286 L210 252 C244 210 282 190 326 190 L372 190 C388 228 420 252 466 268 L548 300 C586 316 598 346 594 ${upperTop} Z`)}
    ${OUTLINE(kind === "runner" ? "M20 360 H572 Q596 360 596 388 V410 Q596 440 566 440 H52 Q14 440 16 400Z" : "M26 380 H574 Q592 380 592 398 V410 Q592 432 570 432 H50 Q20 432 22 404Z")}
  </g>`;
}

/** Contorno sutil: que los productos blancos se lean sobre fondo blanco. */
const OUTLINE = (d: string) =>
  `<path fill="none" stroke="#0B0E11" stroke-opacity=".32" stroke-width="4" stroke-linejoin="round" d="${d}"/>`;

function top(kind: "hoodie" | "crewneck" | "camiseta" | "chaqueta", c: Colors) {
  const short = kind === "camiseta";
  const body = short
    ? "M190 110 C220 92 258 84 300 84 C342 84 380 92 410 110 L520 160 L560 270 L480 296 L452 230 L452 520 L148 520 L148 230 L120 296 L40 270 L80 160Z"
    : "M190 110 C220 92 258 84 300 84 C342 84 380 92 410 110 L500 156 L556 430 L494 446 L452 260 L452 530 L148 530 L148 260 L106 446 L44 430 L100 156Z";
  const hood =
    kind === "hoodie"
      ? `<path fill="${c.main}" d="M206 120 C210 60 250 30 300 30 C350 30 390 60 394 120 C370 150 336 166 300 166 C264 166 230 150 206 120Z"/>
         <path fill="${c.accent}" d="M232 118 C246 80 270 66 300 66 C330 66 354 80 368 118 C350 136 326 146 300 146 C274 146 250 136 232 118Z"/>
         <path stroke="${c.detail}" stroke-width="6" stroke-linecap="round" d="M280 150 V220 M320 150 V220"/>
         <path fill="none" stroke="#000" stroke-opacity=".25" stroke-width="5" d="M200 400 H400 L384 470 H216Z"/>`
      : `<path fill="none" stroke="${c.accent}" stroke-width="16" d="M244 96 C262 120 280 128 300 128 C320 128 338 120 356 96"/>`;
  const zip =
    kind === "chaqueta"
      ? `<path stroke="${c.detail}" stroke-width="6" d="M300 128 V530"/>
         <path fill="${c.accent}" d="M100 156 L190 110 L206 140 L118 190Z M500 156 L410 110 L394 140 L482 190Z"/>
         <path fill="${c.accent}" d="M44 430 L106 446 L112 420 L50 404Z M556 430 L494 446 L488 420 L550 404Z"/>`
      : "";
  const cuffs = short
    ? ""
    : `<path fill="#000" opacity=".2" d="M44 430 L106 446 L102 464 L40 448Z M556 430 L494 446 L498 464 L560 448Z"/>`;
  return `
  <defs>${volume("v")}</defs>
  <path fill="${c.main}" d="${body}"/>
  ${cuffs}
  <path fill="#000" opacity=".18" d="M148 506 H452 V530 H148Z"/>
  ${hood}${zip}
  <path fill="url(#v)" d="${body}"/>
  ${OUTLINE(body)}`;
}

function pants(kind: "jogger" | "cargo" | "short", c: Colors) {
  const body =
    kind === "short"
      ? "M170 120 H430 L470 380 L320 396 L300 230 L280 396 L130 380Z"
      : kind === "cargo"
        ? "M180 40 H420 L470 560 L326 572 L300 200 L274 572 L130 560Z"
        : "M190 40 H410 L440 520 L436 556 L326 560 L300 200 L274 560 L164 556 L160 520Z";
  const waistY = kind === "short" ? 120 : 40;
  const extras =
    kind === "cargo"
      ? `<path fill="${c.accent}" d="M146 300 H222 V390 H152Z M378 300 H454 L448 390 H378Z"/>
         <path stroke="#000" stroke-opacity=".3" stroke-width="5" d="M146 318 H222 M378 318 H454"/>`
      : kind === "jogger"
        ? `<path fill="${c.accent}" d="M160 520 H276 L274 560 H164Z M324 520 H440 L436 556 H326Z"/>`
        : "";
  return `
  <defs>${volume("v")}</defs>
  <path fill="${c.main}" d="${body}"/>
  <path fill="${c.accent}" d="M${kind === "short" ? "170" : kind === "cargo" ? "180" : "190"} ${waistY} H${kind === "short" ? "430" : kind === "cargo" ? "420" : "410"} V${waistY + 34} H${kind === "short" ? "172" : kind === "cargo" ? "181" : "191"}Z"/>
  <path stroke="#fff" stroke-opacity=".6" stroke-width="5" stroke-linecap="round" d="M292 ${waistY + 34} L286 ${waistY + 80} M308 ${waistY + 34} L314 ${waistY + 80}"/>
  ${extras}
  <path fill="url(#v)" d="${body}"/>`;
}

function cap(c: Colors) {
  return `
  <defs>${volume("v")}</defs>
  <path fill="${c.main}" d="M120 360 C110 230 200 150 320 150 C430 150 500 230 500 340 L500 372 L120 372Z"/>
  <path fill="#000" opacity=".2" d="M300 152 C320 230 330 300 330 372 L310 372 C306 300 298 230 290 152Z"/>
  <path fill="${c.main}" d="M480 344 C560 344 590 370 592 392 C540 404 470 400 420 388 L430 344Z"/>
  <path fill="#000" opacity=".25" d="M430 384 C480 396 540 400 592 392 L590 400 C540 412 470 408 420 396Z"/>
  <circle cx="318" cy="156" r="12" fill="${c.accent}"/>
  <path fill="${c.accent}" d="M190 260 h90 v34 h-90z"/>
  <path fill="url(#v)" d="M120 360 C110 230 200 150 320 150 C430 150 500 230 500 340 L500 372 L120 372Z"/>`;
}

function bag(c: Colors) {
  return `
  <defs>${volume("v")}</defs>
  <path fill="none" stroke="${c.main}" stroke-width="22" stroke-linecap="round" d="M150 290 C150 120 450 120 450 290"/>
  <rect x="110" y="270" width="380" height="240" rx="46" fill="${c.main}"/>
  <path stroke="${c.accent}" stroke-width="7" stroke-linecap="round" d="M150 330 H450"/>
  <rect x="160" y="370" width="280" height="96" rx="24" fill="#000" opacity=".25"/>
  <path fill="${c.accent}" d="M270 400 h60 v20 h-60z"/>
  <rect x="110" y="270" width="380" height="240" rx="46" fill="url(#v)"/>`;
}

function perfume(kind: "rect" | "redondo" | "alto" | "facetado", c: Colors) {
  const liquid = `
    <linearGradient id="liq" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${c.main}" stop-opacity=".85"/>
      <stop offset="1" stop-color="${c.main}"/>
    </linearGradient>`;
  const bottles: Record<typeof kind, { cap: string; body: string; label: string }> = {
    rect: {
      cap: `<rect x="236" y="70" width="128" height="120" rx="10" fill="${c.accent}"/>`,
      body: "M150 214 H450 Q480 214 480 244 V540 Q480 570 450 570 H150 Q120 570 120 540 V244 Q120 214 150 214Z",
      label: `<rect x="196" y="350" width="208" height="90" rx="4" fill="#fff" opacity=".9"/>`,
    },
    redondo: {
      cap: `<circle cx="300" cy="120" r="66" fill="${c.accent}"/>`,
      body: "M300 200 C430 200 500 290 500 390 C500 500 410 570 300 570 C190 570 100 500 100 390 C100 290 170 200 300 200Z",
      label: `<rect x="210" y="360" width="180" height="70" rx="35" fill="#fff" opacity=".9"/>`,
    },
    alto: {
      cap: `<rect x="250" y="30" width="100" height="150" rx="50" fill="${c.accent}"/>`,
      body: "M200 196 H400 Q424 196 424 222 V556 Q424 580 400 580 H200 Q176 580 176 556 V222 Q176 196 200 196Z",
      label: `<rect x="220" y="400" width="160" height="70" rx="4" fill="#fff" opacity=".9"/>`,
    },
    facetado: {
      cap: `<path fill="${c.accent}" d="M240 70 H360 L384 110 L360 186 H240 L216 110Z"/>`,
      body: "M190 210 H410 L490 300 V490 L410 576 H190 L110 490 V300Z",
      label: `<path fill="#fff" opacity=".9" d="M220 360 H380 L400 400 L380 440 H220 L200 400Z"/>`,
    },
  };
  const b = bottles[kind];
  return `
  <defs>${liquid}${volume("v")}
    <linearGradient id="glass" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity=".45"/>
      <stop offset=".18" stop-color="#fff" stop-opacity="0"/>
      <stop offset=".8" stop-color="#fff" stop-opacity="0"/>
      <stop offset="1" stop-color="#fff" stop-opacity=".25"/>
    </linearGradient>
  </defs>
  <rect x="270" y="180" width="60" height="40" fill="${c.accent}" opacity=".8"/>
  <path fill="url(#liq)" d="${b.body}"/>
  <path fill="url(#glass)" d="${b.body}"/>
  ${b.label}
  <path stroke="${c.main}" stroke-width="6" stroke-linecap="round" d="M250 ${kind === "alto" ? 425 : kind === "redondo" ? 395 : 385} H350"/>
  ${b.cap}
  <path fill="url(#v)" d="${b.body}" opacity=".7"/>`;
}

export function productArt(
  kind: ArtKind,
  colors: { main: string; accent: string; detail?: string },
) {
  const c: Colors = { ...colors, detail: colors.detail ?? "#F4F4F4" };
  switch (kind) {
    case "sneaker-alta":
      return sneaker("alta", c);
    case "sneaker-baja":
      return sneaker("baja", c);
    case "sneaker-runner":
      return sneaker("runner", c);
    case "hoodie":
    case "crewneck":
    case "camiseta":
    case "chaqueta":
      return top(kind, c);
    case "jogger":
    case "cargo":
    case "short":
      return pants(kind, c);
    case "gorra":
      return cap(c);
    case "bolso":
      return bag(c);
    case "perfume-rect":
      return perfume("rect", c);
    case "perfume-redondo":
      return perfume("redondo", c);
    case "perfume-alto":
      return perfume("alto", c);
    case "perfume-facetado":
      return perfume("facetado", c);
  }
}
