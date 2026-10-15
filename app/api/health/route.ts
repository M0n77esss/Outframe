/** Comprobación de salud para monitoreo y despliegues. */
export function GET() {
  return Response.json({ ok: true, service: "outspace-web" });
}
