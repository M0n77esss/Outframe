import "server-only";

/**
 * Google Wallet / Apple Wallet — PREPARADO, NO ACTIVO (fase posterior).
 *
 * Para activarlo:
 * - Google Wallet: cuenta de emisor en Google Pay & Wallet Console, clase "Loyalty" y una cuenta
 *   de servicio. Se firma un JWT con el objeto del pase y se enlaza a
 *   https://pay.google.com/gp/v/save/<jwt>.
 * - Apple Wallet: Pass Type ID y certificado en Apple Developer; se genera un .pkpass firmado
 *   (pass.json + imágenes + manifest + firma PKCS#7).
 * Ambos usan los mismos datos de la tarjeta: número de socio, nombre, nivel y saldo.
 */
export type WalletPassData = {
  memberNumber: string;
  name: string;
  tierName: string;
  points: number;
};

export interface WalletProvider {
  readonly id: "google" | "apple";
  /** URL o archivo para añadir la tarjeta a la billetera del móvil. */
  createPass(
    data: WalletPassData,
  ): Promise<{ url: string } | { file: Uint8Array; contentType: string }>;
}

/** Hoy no hay ninguna billetera configurada: la interfaz muestra "Muy pronto". */
export function walletProviders(): WalletProvider[] {
  return [];
}
