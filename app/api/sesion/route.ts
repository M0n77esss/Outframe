import { demoAuthEnabled, endSession, getSessionUser, startDemoSession } from "@/lib/auth/session";

/**
 * Sesión de PRUEBA (Fase 2). GET: quién soy. POST: entrar como cliente de prueba. DELETE: salir.
 * Se reemplaza por Supabase Auth en la Fase 3.
 */
export async function GET() {
  return Response.json(
    { user: await getSessionUser(), demoAuth: demoAuthEnabled() },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST() {
  if (!demoAuthEnabled()) {
    return Response.json({ error: "El inicio de sesión llega en la Fase 3." }, { status: 404 });
  }
  return Response.json({ user: await startDemoSession() });
}

export async function DELETE() {
  await endSession();
  return Response.json({ user: null });
}
