import { z } from "zod";
import { listWishlistIds, setWishlisted } from "@/lib/account/server";
import { getSessionUser } from "@/lib/auth/session";

/** Lista de deseos de la cuenta. GET: ids. POST { productId, on }: añadir o quitar. */
export async function GET() {
  const user = await getSessionUser();
  return Response.json(
    { ids: user ? await listWishlistIds(user.id) : [] },
    { headers: { "Cache-Control": "no-store" } },
  );
}

const body = z.object({ productId: z.uuid(), on: z.boolean() });

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user)
    return Response.json({ error: "Entra para guardar tu lista de deseos." }, { status: 401 });
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Datos inválidos." }, { status: 400 });
  try {
    await setWishlisted(user.id, parsed.data.productId, parsed.data.on);
  } catch {
    return Response.json({ error: "Ese producto no existe." }, { status: 404 });
  }
  return Response.json({ ok: true });
}
