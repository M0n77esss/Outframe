import { exportAccountData } from "@/lib/account/server";
import { getSessionUser } from "@/lib/auth/session";

/** Descarga de todos los datos de la cuenta en JSON (derecho a conocer, Ley 1581 de 2012). */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "Entra a tu cuenta primero." }, { status: 401 });
  const data = await exportAccountData(user.id);
  return new Response(JSON.stringify({ correo: user.email, ...data }, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="outspace-mis-datos.json"`,
      "Cache-Control": "no-store",
    },
  });
}
