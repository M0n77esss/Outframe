"use client";

import Link from "next/link";
import { useActionState, useId } from "react";
import { subscribeNewsletter, type NewsletterState } from "@/app/(tienda)/actions";
import { IconArrowRight } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

const INITIAL: NewsletterState = { status: "idle", message: "" };

export function NewsletterForm() {
  const [state, action, pending] = useActionState(subscribeNewsletter, INITIAL);
  const emailId = useId();
  const consentId = useId();
  const msgId = useId();

  return (
    <form action={action} className="w-full max-w-xl" noValidate>
      <label htmlFor={emailId} className="sr-only">
        Tu correo
      </label>
      <div className="flex items-stretch border-b-2 border-blanco focus-within:border-azul-cielo">
        <input
          id={emailId}
          name="email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          placeholder="tu@correo.com"
          aria-describedby={msgId}
          aria-invalid={state.status === "error" || undefined}
          className="min-w-0 flex-1 bg-transparent py-3 font-titular text-lg text-blanco outline-none placeholder:text-tinta-300 sm:text-2xl"
        />
        <button
          type="submit"
          disabled={pending}
          className="my-2 grid size-12 shrink-0 place-items-center bg-azul-cielo text-negro transition-colors octagono hover:bg-blanco disabled:opacity-50"
          aria-label="Suscribirme"
        >
          <IconArrowRight size={20} />
        </button>
      </div>
      <div className="mt-4 flex items-start gap-3">
        <input
          id={consentId}
          name="consent"
          type="checkbox"
          required
          className="mt-0.5 size-5 shrink-0 accent-azul-cielo"
        />
        <label htmlFor={consentId} className="text-xs leading-relaxed text-tinta-300">
          Autorizo a Outspace a tratar mi correo para enviarme novedades y promociones, según la{" "}
          <Link
            href="/preguntas-frecuentes#datos"
            className="underline underline-offset-2 hover:text-blanco"
          >
            política de tratamiento de datos
          </Link>{" "}
          (Ley 1581 de 2012). Puedo darme de baja cuando quiera.
        </label>
      </div>
      <p
        id={msgId}
        role="status"
        className={cn(
          "mt-4 min-h-5 font-etiqueta",
          state.status === "ok" && "text-azul-cielo",
          state.status === "error" && "text-celeste",
        )}
      >
        {state.message}
      </p>
    </form>
  );
}
