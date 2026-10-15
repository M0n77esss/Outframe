"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, Suspense, useEffect, useId, useRef, useState, useTransition } from "react";
import { googleSignIn, sendCode, verifyCode } from "@/app/(tienda)/entrar/actions";
import { IconMail } from "@/components/ui/icons";
import { safeNextPath } from "@/lib/auth/next-path";
import { useCart } from "@/lib/cart/store";
import { Field, Input, describedBy } from "./field";

const RESEND_SECONDS = 60;

/**
 * Entrar o crear cuenta (es el mismo paso): correo → código de 6 dígitos (o el enlace del correo),
 * o Google. Al terminar va a /entrar/listo, que junta el carrito y pide completar el registro.
 */
/** "siguiente" se lee al usarlo (no al pintar): así el formulario sale en el HTML sin saltos. */
function nextFromUrl() {
  return safeNextPath(new URLSearchParams(window.location.search).get("siguiente"));
}

export function LoginForm({ demoAuth = false }: { demoAuth?: boolean }) {
  const router = useRouter();
  const user = useCart((s) => s.user);
  const ready = useCart((s) => s.ready);
  const logout = useCart((s) => s.logout);

  const [step, setStep] = useState<"correo" | "codigo">("correo");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [pending, start] = useTransition();
  const codeRef = useRef<HTMLInputElement>(null);
  const emailId = useId();
  const codeId = useId();
  const finish = () => `/entrar/listo?siguiente=${encodeURIComponent(nextFromUrl())}`;

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  function requestCode(e?: FormEvent) {
    e?.preventDefault();
    setError("");
    start(async () => {
      const res = await sendCode(email, nextFromUrl());
      if (!res.ok) return setError(res.error);
      setStep("codigo");
      setCode("");
      setCooldown(RESEND_SECONDS);
      requestAnimationFrame(() => codeRef.current?.focus());
    });
  }

  function submitCode(e: FormEvent) {
    e.preventDefault();
    setError("");
    start(async () => {
      const res = await verifyCode(email, code);
      if (!res.ok) return setError(res.error);
      router.replace(finish());
    });
  }

  function google() {
    setError("");
    start(async () => {
      const res = await googleSignIn(nextFromUrl());
      if (!res.ok) return setError(res.error);
      window.location.assign(res.url!);
    });
  }

  function demo() {
    setError("");
    start(async () => {
      const res = await fetch("/api/sesion", { method: "POST" });
      if (!res.ok) return setError("La sesión de prueba está desactivada.");
      router.replace(finish());
    });
  }

  if (ready && user) {
    return (
      <div className="grid max-w-md gap-4">
        <p className="text-lg">
          Ya entraste como <strong className="font-titular">{user.name}</strong>.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/cuenta"
            className="grid h-12 place-items-center bg-azul-cielo px-6 font-titular text-sm text-negro hover:bg-negro hover:text-blanco"
          >
            Ir a mi cuenta
          </Link>
          <button
            type="button"
            onClick={() => start(() => logout())}
            disabled={pending}
            className="h-12 border-2 border-linea px-6 font-titular text-sm hover:bg-texto hover:text-fondo disabled:opacity-50"
          >
            Salir
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid w-full max-w-md gap-6">
      <Suspense>
        <LinkError />
      </Suspense>
      {step === "correo" ? (
        <form onSubmit={requestCode} className="grid gap-4" noValidate>
          <Field id={emailId} label="Tu correo" error={error || undefined}>
            <Input
              id={emailId}
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              placeholder="tucorreo@ejemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={describedBy(emailId, error)}
            />
          </Field>
          <button
            type="submit"
            disabled={pending || !email}
            className="flex h-14 items-center justify-center gap-3 bg-azul-cielo font-titular text-negro transition-colors hover:bg-negro hover:text-blanco disabled:opacity-50"
          >
            <IconMail size={20} /> {pending ? "Enviando…" : "Recibir código"}
          </button>
          <p className="text-xs text-texto-suave">
            Si no tienes cuenta, la creamos con este correo. Sin contraseñas.
          </p>
        </form>
      ) : (
        <form onSubmit={submitCode} className="grid gap-4" noValidate>
          <p className="text-sm" role="status">
            Te mandamos un código a <strong>{email}</strong>. También puedes tocar el enlace del
            correo desde este mismo navegador.
          </p>
          <Field id={codeId} label="Código de 6 dígitos" error={error || undefined}>
            <Input
              ref={codeRef}
              id={codeId}
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              placeholder="000000"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              aria-invalid={error ? true : undefined}
              aria-describedby={describedBy(codeId, error)}
              className="text-center font-mono text-2xl tracking-[0.5em]"
            />
          </Field>
          <button
            type="submit"
            disabled={pending || code.length !== 6}
            className="h-14 bg-azul-cielo font-titular text-negro transition-colors hover:bg-negro hover:text-blanco disabled:opacity-50"
          >
            {pending ? "Revisando…" : "Entrar"}
          </button>
          <div className="flex flex-wrap justify-between gap-3 font-etiqueta">
            <button
              type="button"
              onClick={() => {
                setStep("correo");
                setError("");
              }}
              className="underline underline-offset-4 hover:text-acento-texto"
            >
              Cambiar correo
            </button>
            <button
              type="button"
              onClick={() => requestCode()}
              disabled={pending || cooldown > 0}
              className="underline underline-offset-4 hover:text-acento-texto disabled:no-underline disabled:opacity-60"
            >
              {cooldown > 0 ? `Reenviar en ${cooldown} s` : "Reenviar código"}
            </button>
          </div>
        </form>
      )}

      <div className="flex items-center gap-3 font-etiqueta text-texto-suave" aria-hidden="true">
        <span className="h-px flex-1 bg-linea-suave" /> o{" "}
        <span className="h-px flex-1 bg-linea-suave" />
      </div>

      <button
        type="button"
        onClick={google}
        disabled={pending}
        className="flex h-14 items-center justify-center gap-3 border-2 border-linea font-titular text-sm transition-shadow hover:shadow-[4px_4px_0_0_var(--color-azul-cielo)] disabled:opacity-50"
      >
        <GoogleMark /> Seguir con Google
      </button>

      {demoAuth && (
        <div className="grid gap-2 border-2 border-dashed border-azul-medio p-4">
          <p className="font-etiqueta text-acento-texto">[ Solo en desarrollo ]</p>
          <button
            type="button"
            onClick={demo}
            disabled={pending}
            className="h-12 bg-texto font-titular text-sm text-fondo hover:bg-azul-cielo hover:text-negro disabled:opacity-50"
          >
            Entrar como cliente de prueba
          </button>
        </div>
      )}

      <p className="text-xs text-texto-suave">
        Al crear tu cuenta te pediremos aceptar la{" "}
        <Link href="/tratamiento-de-datos" className="underline underline-offset-2">
          política de tratamiento de datos
        </Link>
        .
      </p>
    </div>
  );
}

/** Aviso si el enlace mágico venció (lee la URL: va en su propio Suspense para no frenar el resto). */
function LinkError() {
  const params = useSearchParams();
  if (params.get("error") !== "enlace") return null;
  return (
    <p role="alert" className="border-l-4 border-azul-cielo bg-niebla px-4 py-3 text-sm text-negro">
      El enlace venció o ya se usó. Pide un código nuevo.
    </p>
  );
}

/** Logo de Google (marca registrada: colores oficiales, solo como identificador del botón). */
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
  );
}
