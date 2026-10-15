"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { safeNextPath } from "@/lib/auth/next-path";
import { useCart } from "@/lib/cart/store";

/**
 * Último paso de cualquier forma de entrar: junta el carrito del invitado con el de la cuenta
 * (sin duplicar) y, si es la primera vez, lleva a completar el registro.
 */
export function LoginFinish() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNextPath(params.get("siguiente"));
  const afterLogin = useCart((s) => s.afterLogin);
  const ready = useCart((s) => s.ready);
  const [failed, setFailed] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    // Espera a que el carrito local cargue para no perder lo que el invitado había añadido.
    if (!ready || started.current) return;
    started.current = true;
    afterLogin()
      .then(({ onboarding }) =>
        router.replace(
          onboarding ? `/cuenta/bienvenida?siguiente=${encodeURIComponent(next)}` : next,
        ),
      )
      .catch(() => setFailed(true));
  }, [ready, afterLogin, router, next]);

  if (failed) {
    return (
      <p role="alert" className="max-w-sm text-center">
        No pudimos iniciar tu sesión.{" "}
        <a href="/entrar" className="underline underline-offset-4">
          Intenta de nuevo
        </a>
        .
      </p>
    );
  }
  return (
    <p role="status" className="font-etiqueta text-texto-suave motion-ok:animate-pulse">
      [ Juntando tu carrito… ]
    </p>
  );
}
