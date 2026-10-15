import { releaseExpiredReservations } from "@/lib/orders/server";

/**
 * Libera el stock de los pedidos que no se pagaron en 30 minutos. Lo llama Vercel Cron con la
 * cabecera Authorization: Bearer CRON_SECRET. (También se ejecuta al crear cada pedido.)
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "No autorizado." }, { status: 401 });
  }
  const released = await releaseExpiredReservations();
  return Response.json({ released });
}
