import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getSessionUser } from "@/lib/auth/session";
import { getProfile } from "@/lib/account/server";
import { memberQrDataUrl } from "@/lib/loyalty/qr";
import { getClubCard } from "@/lib/loyalty/server";
import { formatNumber } from "@/lib/money";

/**
 * "Descargar tarjeta": PNG de la tarjeta del socio (anverso), generada en el servidor con las
 * fuentes de la marca. Solo para el dueño de la tarjeta.
 */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "Entra a tu cuenta." }, { status: 401 });
  const profile = await getProfile(user.id);
  const card = await getClubCard(user.id, profile?.fullName ?? user.name);
  const [archivo, spaceMono, globe, figure, qr] = await Promise.all([
    readFile(join(process.cwd(), "assets/fonts/archivo-latin-900-normal.woff")),
    readFile(join(process.cwd(), "assets/fonts/space-mono-latin-700-normal.woff")),
    readFile(join(process.cwd(), "public/brand/globo-blanco.svg"), "utf8"),
    readFile(join(process.cwd(), "public/brand/figura-negro.svg"), "utf8"),
    memberQrDataUrl(card.memberNumber),
  ]);
  const svg = (s: string) => `data:image/svg+xml;base64,${Buffer.from(s).toString("base64")}`;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        padding: 56,
        borderRadius: 40,
        overflow: "hidden",
        background:
          "linear-gradient(135deg, #BDBDBD 0%, #D0D0D0 30%, #E0E0E0 60%, #ECECEC 85%, #F6F6F6 100%)",
        color: "#000",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={svg(globe)}
        alt=""
        width={620}
        height={620}
        style={{ position: "absolute", right: -120, top: -80, opacity: 0.35 }}
      />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          flex: 1,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontFamily: "Space Mono", fontSize: 24, letterSpacing: 3 }}>
              [ OUTSPACE CLUB ]
            </div>
            <div style={{ fontFamily: "Archivo", fontSize: 76, lineHeight: 1, marginTop: 14 }}>
              {card.tier.name.toUpperCase()}
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={svg(figure)} alt="" width={210} height={126} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontFamily: "Archivo", fontSize: 92, lineHeight: 1 }}>
              {formatNumber(card.balance.available)}
            </div>
            <div style={{ fontFamily: "Space Mono", fontSize: 22, letterSpacing: 2, marginTop: 6 }}>
              PUNTOS DISPONIBLES
            </div>
            <div style={{ fontFamily: "Archivo", fontSize: 36, marginTop: 34 }}>
              {card.name.toUpperCase()}
            </div>
            <div style={{ fontFamily: "Space Mono", fontSize: 26, letterSpacing: 4, marginTop: 6 }}>
              {card.memberNumber}
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="" width={190} height={190} style={{ borderRadius: 12 }} />
        </div>
      </div>
    </div>,
    {
      width: 1200,
      height: 756,
      fonts: [
        { name: "Archivo", data: archivo, weight: 900, style: "normal" },
        { name: "Space Mono", data: spaceMono, weight: 700, style: "normal" },
      ],
      headers: {
        "Content-Disposition": `attachment; filename="tarjeta-outspace-${card.memberNumber}.png"`,
        "Cache-Control": "no-store",
      },
    },
  );
}
