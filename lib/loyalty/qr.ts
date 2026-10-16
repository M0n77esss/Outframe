import "server-only";
import QRCode from "qrcode";

/** Código QR (SVG) con el número de socio. Se genera en el servidor: no pesa en el navegador. */
export async function memberQrSvg(memberNumber: string, color = "#000000"): Promise<string> {
  return QRCode.toString(memberNumber, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 0,
    color: { dark: color, light: "#0000" },
  });
}

export async function memberQrDataUrl(memberNumber: string): Promise<string> {
  return QRCode.toDataURL(memberNumber, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 240,
    color: { dark: "#000000", light: "#FFFFFF" },
  });
}
