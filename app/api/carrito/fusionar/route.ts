import { getSessionUser } from "@/lib/auth/session";
import { cartInputSchema, mergeIntoAccount } from "@/lib/cart/server";

/** POST /api/carrito/fusionar → junta el carrito del invitado con el de la cuenta (sin duplicar). */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "Inicia sesión primero." }, { status: 401 });
  const parsed = cartInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Carrito inválido." }, { status: 400 });
  const priced = await mergeIntoAccount(user.id, parsed.data);
  return Response.json(priced, { headers: { "Cache-Control": "no-store" } });
}
