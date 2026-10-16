import { releaseExpiredReservations } from "@/lib/orders/server";
import { purgeRateLimits } from "@/lib/security/rate-limit";

/**
 * Libera el stock de los pedidos que no se pagaron en 30 minutos. Lo llama Vercel Cron con la
 * cabecera Authorization: Bearer CRON_SECRET. (También se ejecuta al crear cada pedido.)
 * De paso borra las ventanas viejas de los límites de intentos.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "No autorizado." }, { status: 401 });
  }
  const released = await releaseExpiredReservations();
  const purgedLimits = await purgeRateLimits();
  return Response.json({ released, purgedLimits });
}
