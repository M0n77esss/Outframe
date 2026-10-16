"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { adjustPointsAction } from "@/app/admin/actions";
import { buttonClass, inputClass } from "./ui";

/** Ajuste manual de puntos: suma o resta, siempre con motivo. Queda registrado quién y por qué. */
export function AdjustPoints({ userId }: { userId: string }) {
  const router = useRouter();
  const [points, setPoints] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        setMessage(null);
        start(async () => {
          const res = await adjustPointsAction(userId, { points: Number(points), reason });
          if (!res.ok) {
            setMessage({
              ok: false,
              text: res.fields ? Object.values(res.fields).join(" ") : res.error,
            });
            return;
          }
          setMessage({ ok: true, text: "Ajuste registrado." });
          setPoints("");
          setReason("");
          router.refresh();
        });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
        <label className="grid gap-1 text-xs">
          Puntos (+ / −)
          <input
            className={`${inputClass} font-mono`}
            inputMode="numeric"
            placeholder="-200"
            value={points}
            onChange={(e) => setPoints(e.target.value.replace(/[^\d-]/g, ""))}
          />
        </label>
        <label className="grid gap-1 text-xs">
          Motivo
          <input
            className={inputClass}
            placeholder="Compensación por demora en el envío"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
      </div>
      <button className={buttonClass.primary} disabled={pending || !points || !reason}>
        {pending ? "Guardando…" : "Registrar ajuste"}
      </button>
      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={message.ok ? "text-sm" : "text-sm font-semibold text-acento-texto"}
        >
          {message.text}
        </p>
      )}
    </form>
  );
}
