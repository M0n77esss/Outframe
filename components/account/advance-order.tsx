"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { advanceTestOrderAction } from "@/app/(tienda)/cuenta/actions";

/** Solo en desarrollo: avanza el pedido como lo hará el equipo desde el admin. */
export function AdvanceOrder({ number, next }: { number: string; next: "enviado" | "entregado" }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <div className="grid gap-2 border-2 border-dashed border-azul-medio p-4">
      <p className="font-etiqueta text-acento-texto">[ Solo en desarrollo ]</p>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await advanceTestOrderAction(number);
            if (!res.ok) return setError(res.error ?? "No se pudo.");
            router.refresh();
          })
        }
        className="h-11 justify-self-start bg-texto px-5 font-titular text-xs text-fondo hover:bg-azul-cielo hover:text-negro disabled:opacity-50"
      >
        {next === "enviado" ? "Marcar como enviado (con guía)" : "Marcar como entregado"}
      </button>
      {error && (
        <p role="alert" className="text-xs text-acento-texto">
          {error}
        </p>
      )}
    </div>
  );
}
