import { readLocalFile } from "@/lib/storage";

/** Sirve las fotos subidas en desarrollo (almacenamiento local). En producción van a Supabase. */
export async function GET(_request: Request, { params }: RouteContext<"/api/archivos/[...ruta]">) {
  const { ruta } = await params;
  if (!ruta.every((p) => /^[a-z0-9-]+(\.webp)?$/i.test(p)))
    return new Response(null, { status: 404 });
  const file = await readLocalFile(ruta);
  if (!file) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
