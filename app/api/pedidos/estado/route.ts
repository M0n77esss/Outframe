import { getSessionUser } from "@/lib/auth/session";
import { getOrderResult } from "@/lib/orders/server";
import { orderLookupSchema, paramsOf } from "@/lib/security/params";

/**
 * Estado REAL del pedido (base de datos), para la página de resultado. Solo se ve con la llave del
 * pedido o desde la cuenta dueña. Lo que diga el navegador al volver de la pasarela no cuenta.
 */
export async function GET(request: Request) {
  const p = orderLookupSchema.safeParse(paramsOf(request.url));
  if (!p.success) return Response.json({ error: "Datos inválidos." }, { status: 400 });
  const order = await getOrderResult(p.data.pedido, p.data.t ?? null, await getSessionUser());
  if (!order) return Response.json({ error: "Pedido no encontrado." }, { status: 404 });
  return Response.json({ status: order.status }, { headers: { "Cache-Control": "no-store" } });
}
