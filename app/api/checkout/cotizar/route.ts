import { z } from "zod";
import { cartInputSchema } from "@/lib/cart/server";
import { quoteCheckout } from "@/lib/orders/server";

/** Cotización del checkout: carrito con precios frescos + envío según el municipio (código DANE). */
const body = z.object({
  cart: cartInputSchema,
  municipalityCode: z
    .string()
    .regex(/^\d{5}$/)
    .nullish(),
});

export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Datos inválidos." }, { status: 400 });
  const quote = await quoteCheckout(parsed.data.cart, parsed.data.municipalityCode);
  return Response.json(quote, { headers: { "Cache-Control": "no-store" } });
}
