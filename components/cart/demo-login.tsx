"use client";

import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart/store";

/** Entrar / salir con la sesión de prueba. Al entrar, el carrito del invitado se fusiona con el de la cuenta. */
export function DemoLogin() {
  const user = useCart((s) => s.user);
  const ready = useCart((s) => s.ready);
  const login = useCart((s) => s.login);
  const logout = useCart((s) => s.logout);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/sesion", { cache: "no-store" })
      .then((r) => r.json() as Promise<{ demoAuth: boolean }>)
      .then((d) => setEnabled(d.demoAuth))
      .catch(() => setEnabled(false));
  }, []);

  async function run(fn: () => Promise<void>, ok: string) {
    setBusy(true);
    setMessage("");
    try {
      await fn();
      setMessage(ok);
    } catch {
      setMessage("Algo falló. Intenta de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  if (!ready || enabled === null)
    return <p className="font-etiqueta text-texto-suave">[ Cargando… ]</p>;

  if (!enabled) {
    return (
      <p className="max-w-md text-sm text-texto-suave">
        Muy pronto podrás entrar con tu correo o con Google para guardar tu carrito, tus pedidos y
        tus puntos Outspace.
      </p>
    );
  }

  return (
    <div className="grid max-w-md gap-4">
      <p className="text-sm text-texto-suave">
        <strong className="text-texto">Modo de prueba.</strong> El acceso con correo y Google llega
        en la siguiente fase. Con el cliente de prueba puedes comprobar que tu carrito se guarda en
        la cuenta y se fusiona con el que armaste como invitado.
      </p>
      {user ? (
        <>
          <p className="font-titular">Hola, {user.name}.</p>
          <button
            type="button"
            disabled={busy}
            onClick={() => run(logout, "Saliste. Tu carrito quedó guardado en la cuenta.")}
            className="h-12 border-2 border-linea font-titular text-sm hover:bg-texto hover:text-fondo disabled:opacity-50"
          >
            Salir
          </button>
        </>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => run(login, "¡Listo! Juntamos tu carrito con el de tu cuenta.")}
          className="h-14 bg-azul-cielo font-titular text-negro hover:bg-negro hover:text-blanco disabled:opacity-50"
        >
          Entrar como cliente de prueba
        </button>
      )}
      <p role="status" className="min-h-5 font-etiqueta text-acento-texto">
        {message}
      </p>
    </div>
  );
}
