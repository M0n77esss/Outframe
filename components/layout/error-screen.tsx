"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const KEY = "outspace-recarga";
const WINDOW_MS = 15_000;

/**
 * Si una navegación falla (p. ej. la respuesta del servidor se corta mientras la página se vuelve a
 * generar tras un cambio en el admin), recarga la página UNA vez: la carga completa ya llega bien.
 * Si vuelve a fallar en menos de 15 s, se muestra el error con "Reintentar" (sin bucles).
 */
function reloadOnce(): boolean {
  try {
    const here = location.pathname + location.search;
    const last = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as {
      url: string;
      at: number;
    } | null;
    if (last && last.url === here && Date.now() - last.at < WINDOW_MS) return false;
    sessionStorage.setItem(KEY, JSON.stringify({ url: here, at: Date.now() }));
  } catch {
    return false; // sin sessionStorage no hay cómo evitar un bucle: mejor mostrar el error
  }
  location.reload();
  return true;
}

export function ErrorScreen({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const [reloading, setReloading] = useState(true);

  useEffect(() => {
    console.error(error);
    if (reloadOnce()) return;
    const t = setTimeout(() => setReloading(false), 0);
    return () => clearTimeout(t);
  }, [error]);

  if (reloading) {
    return (
      <main id="contenido" className="grid min-h-[60svh] place-items-center px-6">
        <p className="font-etiqueta text-texto-suave">[ Cargando… ]</p>
      </main>
    );
  }

  return (
    <main
      id="contenido"
      className="tema-oscuro grid min-h-[100svh] place-items-center px-6 text-center"
    >
      <div>
        <p className="font-etiqueta text-acento-texto">
          [ Error{error.digest ? ` · ${error.digest}` : ""} ]
        </p>
        <h1 className="mt-4 font-titular text-[clamp(2.5rem,10vw,7rem)] leading-[0.86]">
          Perdimos <span className="text-azul-cielo">la señal.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-sm text-sm text-texto-suave">
          Algo falló al cargar esta página. Intenta de nuevo; si sigue pasando, escríbenos.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button size="lg" onClick={() => retry()}>
            Reintentar
          </Button>
          <Button asChild size="lg" variant="contorno">
            <Link href="/">Ir al inicio</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
