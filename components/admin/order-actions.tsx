"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { changeOrderStatusAction } from "@/app/admin/actions";
import { ORDER_STATUS, type OrderStatusKey } from "@/lib/account/format";
import { buttonClass, inputClass } from "./ui";

/**
 * Cambiar el estado de un pedido (dispara los correos de enviado y entregado). Solo muestra los
 * pasos permitidos; "pagado" nunca se pone a mano (eso lo hace el webhook de la pasarela).
 */
export function OrderActions({ orderId, allowed }: { orderId: string; allowed: OrderStatusKey[] }) {
  const router = useRouter();
  const [to, setTo] = useState<OrderStatusKey | "">(allowed[0] ?? "");
  const [carrier, setCarrier] = useState("Servientrega");
  const [tracking, setTracking] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  if (!allowed.length) {
    return <p className="text-sm text-texto-suave">Este pedido no admite más cambios manuales.</p>;
  }

  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!to) return;
        const risky = to === "cancelado" || to === "devuelto";
        if (
          risky &&
          !confirm(`¿Seguro? El pedido pasará a ${ORDER_STATUS[to].label} y se liberará el stock.`)
        ) {
          return;
        }
        setMessage(null);
        start(async () => {
          const res = await changeOrderStatusAction(orderId, to, {
            carrier,
            trackingCode: tracking,
            note,
          });
          setMessage(
            res.ok
              ? { ok: true, text: "Estado actualizado. Le avisamos al cliente por correo." }
              : { ok: false, text: res.error },
          );
          if (res.ok) router.refresh();
        });
      }}
    >
      <label className="grid gap-1 text-xs">
        Nuevo estado
        <select
          className={inputClass}
          value={to}
          onChange={(e) => setTo(e.target.value as OrderStatusKey)}
        >
          {allowed.map((s) => (
            <option key={s} value={s}>
              {ORDER_STATUS[s].label}
            </option>
          ))}
        </select>
      </label>
      {to === "enviado" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-xs">
            Transportadora
            <input
              className={inputClass}
              value={carrier}
              onChange={(e) => setCarrier(e.target.value)}
            />
          </label>
          <label className="grid gap-1 text-xs">
            Número de guía
            <input
              className={`${inputClass} font-mono`}
              value={tracking}
              onChange={(e) => setTracking(e.target.value)}
            />
          </label>
        </div>
      )}
      <label className="grid gap-1 text-xs">
        Nota para el cliente (opcional)
        <input
          className={inputClass}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={300}
        />
      </label>
      <button className={buttonClass.primary} disabled={pending}>
        {pending ? "Guardando…" : "Actualizar estado"}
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
