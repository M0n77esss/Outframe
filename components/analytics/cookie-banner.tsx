"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  OPEN_PREFERENCES_EVENT,
  openCookiePreferences,
  readConsent,
  saveConsent,
} from "@/lib/analytics/consent";
import { cn } from "@/lib/utils";

/**
 * Banner de cookies. No bloquea la página ni oculta el contenido: aparece abajo, con "Aceptar todas"
 * y "Solo necesarias" del mismo tamaño, y "Elegir" para decidir por tipo. Se vuelve a abrir desde
 * el footer ("Preferencias de cookies").
 */
export function CookieBanner() {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const headingId = useId();
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      if (!readConsent()) setOpen(true);
    }, 0);
    const reopen = () => {
      const c = readConsent();
      setAnalytics(c?.analytics ?? false);
      setMarketing(c?.marketing ?? false);
      setCustom(true);
      setOpen(true);
      requestAnimationFrame(() => ref.current?.focus());
    };
    window.addEventListener(OPEN_PREFERENCES_EVENT, reopen);
    return () => {
      clearTimeout(t);
      window.removeEventListener(OPEN_PREFERENCES_EVENT, reopen);
    };
  }, []);

  if (!open) return null;

  const decide = (choice: { analytics: boolean; marketing: boolean }) => {
    saveConsent(choice);
    setOpen(false);
  };

  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-labelledby={headingId}
      data-testid="banner-cookies"
      className="tema-oscuro fixed inset-x-0 bottom-0 z-[90] border-t-2 border-azul-cielo bg-negro text-blanco outline-none sm:inset-x-auto sm:right-4 sm:bottom-4 sm:max-w-md sm:border-2 motion-ok:animate-[hoja-sube_0.5s_var(--ease-out-expo)]"
    >
      <div className="grid gap-4 p-5">
        <div>
          <h2 id={headingId} className="font-etiqueta text-azul-cielo">
            [ Cookies ]
          </h2>
          <p className="mt-2 text-sm text-texto-suave">
            Usamos cookies necesarias para el carrito y tu sesión. Con tu permiso, también medimos
            visitas y mostramos anuncios de Outspace en otras redes.{" "}
            <Link href="/politica-de-cookies" className="text-blanco underline underline-offset-2">
              Política de cookies
            </Link>
          </p>
        </div>

        {custom && (
          <fieldset className="grid gap-3 border-t border-linea-suave pt-4 text-sm">
            <legend className="sr-only">Elige qué cookies aceptas</legend>
            <Choice
              label="Necesarias"
              hint="Carrito, sesión y seguridad. Siempre activas."
              checked
              disabled
            />
            <Choice
              label="Analítica"
              hint="Google Analytics: qué páginas se visitan, sin datos personales."
              checked={analytics}
              onChange={setAnalytics}
            />
            <Choice
              label="Publicidad"
              hint="Meta y TikTok: anuncios de Outspace en Instagram, Facebook y TikTok."
              checked={marketing}
              onChange={setMarketing}
            />
          </fieldset>
        )}

        <div className="grid grid-cols-2 gap-2">
          {custom ? (
            <Button
              size="sm"
              className="col-span-2"
              onClick={() => decide({ analytics, marketing })}
            >
              Guardar mi elección
            </Button>
          ) : (
            <>
              <Button size="sm" onClick={() => decide({ analytics: true, marketing: true })}>
                Aceptar todas
              </Button>
              <Button
                size="sm"
                variant="contorno"
                onClick={() => decide({ analytics: false, marketing: false })}
              >
                Solo necesarias
              </Button>
              <button
                type="button"
                className="col-span-2 justify-self-start font-etiqueta text-texto-suave underline underline-offset-4 hover:text-blanco"
                onClick={() => setCustom(true)}
              >
                Elegir cuáles
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function Choice({
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  disabled?: boolean;
  onChange?: (v: boolean) => void;
}) {
  return (
    <label className={cn("flex items-start gap-3", disabled ? "cursor-default" : "cursor-pointer")}>
      <input
        type="checkbox"
        className="mt-0.5 size-5 shrink-0 accent-azul-cielo"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.checked)}
      />
      <span>
        <span className="font-semibold">{label}</span>
        <span className="block text-xs text-texto-suave">{hint}</span>
      </span>
    </label>
  );
}

/** Enlace del footer para volver a abrir el banner. */
export function CookiePreferencesButton({ className }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={openCookiePreferences}>
      Preferencias de cookies
    </button>
  );
}
