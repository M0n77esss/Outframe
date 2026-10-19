import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt =
  "OUTSPACE · Sal de tu espacio. Ropa urbana, sneakers y perfumes con envío a toda Colombia.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const [archivo, spaceMono, logo] = await Promise.all([
    readFile(join(process.cwd(), "assets/fonts/archivo-latin-900-normal.woff")),
    readFile(join(process.cwd(), "assets/fonts/space-mono-latin-700-normal.woff")),
    readFile(join(process.cwd(), "public/brand/logo-completo-blanco.svg"), "utf8"),
  ]);
  const logoSrc = `data:image/svg+xml;base64,${Buffer.from(logo).toString("base64")}`;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background:
          "linear-gradient(180deg, #BDBDBD 0%, #D0D0D0 30%, #E0E0E0 60%, #ECECEC 85%, #F6F6F6 100%)",
        color: "#000",
        padding: 64,
        position: "relative",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          flex: 1,
        }}
      >
        <div style={{ fontFamily: "Space Mono", fontSize: 22, letterSpacing: 2, color: "#fff" }}>
          [ REVISADO UNO POR UNO · ENVÍOS A TODA COLOMBIA ]
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontFamily: "Archivo",
            fontSize: 132,
            lineHeight: 0.86,
            letterSpacing: -4,
            color: "#000",
          }}
        >
          <span>SAL DE</span>
          <span>TU</span>
          <span style={{ color: "#fff" }}>ESPACIO.</span>
        </div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse no usa next/image */}
      <img src={logoSrc} alt="" width={370} height={500} style={{ alignSelf: "center" }} />
    </div>,
    {
      ...size,
      fonts: [
        { name: "Archivo", data: archivo, style: "normal", weight: 900 },
        { name: "Space Mono", data: spaceMono, style: "normal", weight: 700 },
      ],
    },
  );
}
