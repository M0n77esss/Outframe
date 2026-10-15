import { getSessionUser } from "@/lib/auth/session";
import { cartFromOrder } from "@/lib/orders/server";

/** Pedido rechazado o vencido: devuelve sus productos para volver a armar el carrito. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const cart = await cartFromOrder(
    url.searchParams.get("pedido") ?? "",
    url.searchParams.get("t"),
    await getSessionUser(),
  );
  if (!cart) return Response.json({ error: "Pedido no encontrado." }, { status: 404 });
  return Response.json({ cart }, { headers: { "Cache-Control": "no-store" } });
}
