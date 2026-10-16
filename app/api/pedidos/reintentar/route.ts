import { getSessionUser } from "@/lib/auth/session";
import { cartFromOrder } from "@/lib/orders/server";
import { orderLookupSchema, paramsOf } from "@/lib/security/params";

/** Pedido rechazado o vencido: devuelve sus productos para volver a armar el carrito. */
export async function GET(request: Request) {
  const p = orderLookupSchema.safeParse(paramsOf(request.url));
  if (!p.success) return Response.json({ error: "Datos inválidos." }, { status: 400 });
  const cart = await cartFromOrder(p.data.pedido, p.data.t ?? null, await getSessionUser());
  if (!cart) return Response.json({ error: "Pedido no encontrado." }, { status: 404 });
  return Response.json({ cart }, { headers: { "Cache-Control": "no-store" } });
}
