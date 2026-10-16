import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getLoyaltySettings } from "./server";

/** Etiqueta de caché de las reglas públicas del club: revalidateTag("club") al editarlas (admin). */
export const CLUB_TAG = "club";

/** Reglas del club para la página pública (cacheadas). */
export async function getPublicClubSettings() {
  "use cache";
  cacheLife("hours");
  cacheTag(CLUB_TAG);
  return getLoyaltySettings();
}
