"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { deleteAccountAction, setMarketingAction } from "@/app/(tienda)/cuenta/actions";
import { useCart } from "@/lib/cart/store";
import { Field, Input, describedBy } from "./field";

/** Interruptor de publicidad: cada cambio queda registrado con fecha y versión (no se edita el anterior). */
export function MarketingToggle({ initial }: { initial: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  const id = useId();

  return (
    <div className="flex items-start justify-between gap-6">
      <div className="grid gap-1">
        <label htmlFor={id} className="font-titular text-sm">
          Novedades y descuentos
        </label>
        <p className="text-sm text-texto-suave">
          Drops, lanzamientos y cupones por correo y WhatsApp.
        </p>
        <p role="status" className="min-h-4 font-etiqueta text-acento-texto">
          {message}
        </p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={on}
        disabled={pending}
        onClick={() => {
          const next = !on;
          setOn(next);
          start(async () => {
            const res = await setMarketingAction(next);
            if (!res.ok) {
              setOn(!next);
              setMessage(res.error ?? "No se pudo guardar.");
              return;
            }
            setMessage(next ? "[ Autorizado ]" : "[ Ya no te escribiremos ]");
            router.refresh();
          });
        }}
        className="relative h-8 w-14 shrink-0 border-2 border-linea bg-fondo transition-colors disabled:opacity-60 aria-checked:border-azul-medio aria-checked:bg-azul-cielo"
      >
        <span className="sr-only">{on ? "Activado" : "Desactivado"}</span>
        <span
          aria-hidden="true"
          className="absolute top-0.5 left-0.5 size-6 bg-texto transition-transform duration-300 ease-[var(--ease-out-expo)] in-aria-checked:translate-x-6 in-aria-checked:bg-negro"
        />
      </button>
    </div>
  );
}

/** Borrar la cuenta: pide escribir BORRAR. Luego cierra la sesión y limpia el carrito local. */
export function DeleteAccount() {
  const router = useRouter();
  const logout = useCart((s) => s.logout);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const id = useId();

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="h-12 justify-self-start border-2 border-linea px-6 font-titular text-sm hover:bg-texto hover:text-fondo"
      >
        Borrar mi cuenta
      </button>
    );
  }

  return (
    <form
      noValidate
      className="grid max-w-md gap-4 border-2 border-negro p-5"
      onSubmit={(e) => {
        e.preventDefault();
        setError("");
        start(async () => {
          const res = await deleteAccountAction(value);
          if (!res.ok) {
            setError(res.fields?.confirmacion ?? res.error ?? "No pudimos borrar tu cuenta.");
            return;
          }
          await logout();
          router.replace("/?cuenta=borrada");
        });
      }}
    >
      <p className="text-sm">
        <strong>Esto no se puede deshacer.</strong> Borramos tu perfil, direcciones, lista de deseos
        y carrito guardado. Los pedidos se conservan sin tu nombre, como exige la ley contable.
      </p>
      <Field id={id} label="Escribe BORRAR para confirmar" error={error || undefined}>
        <Input
          id={id}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error)}
        />
      </Field>
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={pending}
          className="h-12 bg-negro px-6 font-titular text-sm text-blanco hover:bg-azul-profundo disabled:opacity-50"
        >
          {pending ? "Borrando…" : "Borrar para siempre"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="h-12 border-2 border-linea px-6 font-titular text-sm hover:bg-texto hover:text-fondo"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}
