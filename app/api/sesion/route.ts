import { getProfile, needsOnboarding } from "@/lib/account/server";
import { demoAuthEnabled, endSession, getSessionUser, startDemoSession } from "@/lib/auth/session";

/**
 * GET: quién soy (y si le falta terminar el registro). DELETE: salir (sesión real y de prueba).
 * POST: entrar como cliente de PRUEBA (solo con DEMO_AUTH=true; para desarrollo y pruebas E2E).
 */
export async function GET() {
  const session = await getSessionUser();
  // El nombre que eligió en su perfil manda sobre el del correo o Google.
  const profile = session ? await getProfile(session.id) : null;
  const user = session && profile ? { ...session, name: profile.fullName } : session;
  return Response.json(
    {
      user,
      onboarding: user ? await needsOnboarding(user.id) : false,
      demoAuth: demoAuthEnabled(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  if (!demoAuthEnabled()) {
    return Response.json({ error: "La sesión de prueba está desactivada." }, { status: 404 });
  }
  const key = new URL(request.url).searchParams.get("usuario") ?? undefined;
  return Response.json({ user: await startDemoSession(key) });
}

export async function DELETE() {
  await endSession();
  return Response.json({ user: null });
}
