import Link from "next/link";
import { LogoTexture } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main
      id="contenido"
      className="tema-oscuro relative isolate grid min-h-[100svh] place-items-center overflow-hidden px-6 text-center"
    >
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -z-10 w-[min(36rem,80vw)] -translate-x-1/2 -translate-y-1/2 opacity-80 motion-ok:animate-[flota_6s_ease-in-out_infinite]"
        aria-hidden="true"
      >
        <LogoTexture name="figura-blanco-gris" alt="" sizes="80vw" />
      </div>
      <div>
        <p className="font-etiqueta text-acento-texto">[ Error 404 ]</p>
        <h1 className="mt-4 font-titular text-[clamp(2.5rem,10vw,7rem)] leading-[0.86]">
          Te saliste <span className="text-azul-cielo">del mapa.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-sm text-sm text-texto-suave">
          Esta página no existe o el producto ya no está. Vuelve a la tienda y sigue explorando.
        </p>
        <Button asChild size="lg" arrow className="mt-8">
          <Link href="/tienda">Volver a la tienda</Link>
        </Button>
      </div>
    </main>
  );
}
