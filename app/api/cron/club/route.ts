import { runDailyLoyaltyJob } from "@/lib/loyalty/server";

/**
 * Tarea diaria del Outspace Club (Vercel Cron, vercel.json): libera puntos pendientes al terminar
 * el retracto, caduca los vencidos, recalcula niveles y avisa 30 días antes de que caduquen.
 * Vercel manda Authorization: Bearer CRON_SECRET.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "No autorizado." }, { status: 401 });
  }
  const result = await runDailyLoyaltyJob(new Date(), new URL(request.url).origin);
  return Response.json(result);
}
