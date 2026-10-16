import { getSessionUser } from "@/lib/auth/session";
import { cartOptionsFor } from "@/lib/loyalty/server";

/** Horas de acceso anticipado a los drops del socio (0 si su nivel no lo tiene o no hay sesión). */
export async function GET() {
  const user = await getSessionUser();
  const { earlyAccessHours = 0 } = await cartOptionsFor(user?.id);
  return Response.json({ earlyAccessHours }, { headers: { "Cache-Control": "no-store" } });
}
