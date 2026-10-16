"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { saveClubSettingsAction, saveCouponAction, saveShippingAction } from "@/app/admin/actions";
import { formatCOP } from "@/lib/money";
import { buttonClass, Card, inputClass } from "./ui";

/** Formularios de ajustes del admin: reglas del Club, cupones y envíos. */

function useSave() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const run = (
    fn: () => Promise<{ ok: boolean; error?: string; fields?: Record<string, string> }>,
    okText: string,
  ) => {
    setMessage(null);
    start(async () => {
      const res = await fn();
      if (res.ok) {
        setMessage({ ok: true, text: okText });
        router.refresh();
      } else {
        setMessage({
          ok: false,
          text: res.fields ? Object.values(res.fields).join(" ") : (res.error ?? "Algo falló."),
        });
      }
    });
  };
  return { pending, message, run };
}

function Feedback({ message }: { message: { ok: boolean; text: string } | null }) {
  if (!message) return null;
  return (
    <p
      role={message.ok ? "status" : "alert"}
      className={message.ok ? "text-sm" : "text-sm font-semibold text-acento-texto"}
    >
      {message.text}
    </p>
  );
}

function Num({
  label,
  value,
  onChange,
  step = 1,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  step?: number;
  suffix?: ReactNode;
}) {
  return (
    <label className="grid gap-1 text-xs">
      {label}
      <input
        type="number"
        step={step}
        className={`${inputClass} font-mono`}
        value={Number.isFinite(value) ? value : ""}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {suffix && <span className="text-texto-suave">{suffix}</span>}
    </label>
  );
}

/* ───────────── Club ───────────── */

type ClubForm = {
  copPerPoint: number;
  pointValueCop: number;
  maxRedeemPercent: number;
  tiers: {
    key: "despegue" | "orbita" | "galaxia";
    name: string;
    minSpentCop: number;
    multiplier: number;
  }[];
};

export function ClubSettingsForm({ initial }: { initial: ClubForm }) {
  const [v, setV] = useState(initial);
  const { pending, message, run } = useSave();
  const back = (v.pointValueCop / v.copPerPoint) * 100;
  return (
    <form
      className="grid gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () =>
            saveClubSettingsAction({
              ...v,
              tiers: v.tiers.map(({ key, minSpentCop, multiplier }) => ({
                key,
                minSpentCop,
                multiplier,
              })),
            }),
          "Reglas guardadas. Ya aplican en la tienda.",
        );
      }}
    >
      <Card title="Puntos">
        <div className="grid gap-4 sm:grid-cols-3">
          <Num
            label="1 punto por cada (COP)"
            value={v.copPerPoint}
            step={100}
            onChange={(n) => setV({ ...v, copPerPoint: n })}
          />
          <Num
            label="Valor de 1 punto (COP)"
            value={v.pointValueCop}
            onChange={(n) => setV({ ...v, pointValueCop: n })}
          />
          <Num
            label="Canje máximo (% de los productos)"
            value={v.maxRedeemPercent}
            onChange={(n) => setV({ ...v, maxRedeemPercent: n })}
          />
        </div>
        <p className="text-sm text-texto-suave">
          Hoy cada compra devuelve el{" "}
          <strong>{back.toLocaleString("es-CO", { maximumFractionDigits: 2 })} %</strong> en puntos.
        </p>
      </Card>
      <Card title="Niveles (compras de los últimos 12 meses)">
        <div className="grid gap-4">
          {v.tiers.map((t, i) => (
            <div key={t.key} className="grid gap-3 sm:grid-cols-[10rem_1fr_1fr] sm:items-end">
              <p className="font-titular">{t.name}</p>
              <Num
                label="Desde (COP)"
                value={t.minSpentCop}
                step={10000}
                suffix={formatCOP(t.minSpentCop || 0)}
                onChange={(n) =>
                  setV({
                    ...v,
                    tiers: v.tiers.map((x, k) => (k === i ? { ...x, minSpentCop: n } : x)),
                  })
                }
              />
              <Num
                label="Multiplicador"
                value={t.multiplier}
                step={0.05}
                onChange={(n) =>
                  setV({
                    ...v,
                    tiers: v.tiers.map((x, k) => (k === i ? { ...x, multiplier: n } : x)),
                  })
                }
              />
            </div>
          ))}
        </div>
      </Card>
      <div className="flex flex-wrap items-center gap-3">
        <button className={buttonClass.primary} disabled={pending}>
          {pending ? "Guardando…" : "Guardar reglas"}
        </button>
        <Feedback message={message} />
      </div>
    </form>
  );
}

/* ───────────── Cupones ───────────── */

export type CouponRow = {
  id: string;
  code: string;
  type: "porcentaje" | "valor";
  value: number;
  minSubtotalCop: number;
  startsAt: string | null;
  endsAt: string | null;
  maxUses: number | null;
  uses: number;
  active: boolean;
};

const toLocal = (iso: string | null) =>
  iso ? new Date(new Date(iso).getTime() - 5 * 3_600_000).toISOString().slice(0, 16) : "";
const fromLocal = (v: string) => (v ? `${v}:00-05:00` : null);

export function CouponForm({ coupon, onDone }: { coupon?: CouponRow; onDone?: () => void }) {
  const [v, setV] = useState({
    code: coupon?.code ?? "",
    type: coupon?.type ?? ("porcentaje" as const),
    value: coupon?.value ?? 10,
    minSubtotalCop: coupon?.minSubtotalCop ?? 0,
    startsAt: coupon?.startsAt ?? null,
    endsAt: coupon?.endsAt ?? null,
    maxUses: coupon?.maxUses ?? null,
    active: coupon?.active ?? true,
  });
  const { pending, message, run } = useSave();
  return (
    <form
      className="grid gap-3"
      data-testid={coupon ? `cupon-${coupon.code}` : "cupon-nuevo"}
      onSubmit={(e) => {
        e.preventDefault();
        run(
          async () => {
            const res = await saveCouponAction(v, coupon?.id);
            if (res.ok) onDone?.();
            return res;
          },
          coupon ? "Cupón actualizado." : "Cupón creado.",
        );
      }}
    >
      <div className="grid gap-3 sm:grid-cols-4">
        <label className="grid gap-1 text-xs">
          Código
          <input
            className={`${inputClass} font-mono uppercase`}
            value={v.code}
            onChange={(e) => setV({ ...v, code: e.target.value.toUpperCase() })}
          />
        </label>
        <label className="grid gap-1 text-xs">
          Tipo
          <select
            className={inputClass}
            value={v.type}
            onChange={(e) => setV({ ...v, type: e.target.value as "porcentaje" | "valor" })}
          >
            <option value="porcentaje">Porcentaje</option>
            <option value="valor">Valor fijo (COP)</option>
          </select>
        </label>
        <Num
          label={v.type === "porcentaje" ? "Descuento (%)" : "Descuento (COP)"}
          value={v.value}
          onChange={(n) => setV({ ...v, value: n })}
        />
        <Num
          label="Compra mínima (COP)"
          value={v.minSubtotalCop}
          step={1000}
          onChange={(n) => setV({ ...v, minSubtotalCop: n })}
        />
        <label className="grid gap-1 text-xs">
          Desde
          <input
            type="datetime-local"
            className={inputClass}
            value={toLocal(v.startsAt)}
            onChange={(e) => setV({ ...v, startsAt: fromLocal(e.target.value) })}
          />
        </label>
        <label className="grid gap-1 text-xs">
          Hasta
          <input
            type="datetime-local"
            className={inputClass}
            value={toLocal(v.endsAt)}
            onChange={(e) => setV({ ...v, endsAt: fromLocal(e.target.value) })}
          />
        </label>
        <label className="grid gap-1 text-xs">
          Usos máximos
          <input
            type="number"
            min={1}
            className={`${inputClass} font-mono`}
            placeholder="Ilimitado"
            value={v.maxUses ?? ""}
            onChange={(e) =>
              setV({ ...v, maxUses: e.target.value ? Number(e.target.value) : null })
            }
          />
        </label>
        <label className="flex items-center gap-2 self-end pb-2 text-sm">
          <input
            type="checkbox"
            checked={v.active}
            onChange={(e) => setV({ ...v, active: e.target.checked })}
            className="size-4 accent-azul-medio"
          />
          Activo
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button className={buttonClass.primary} disabled={pending}>
          {pending ? "Guardando…" : coupon ? "Guardar cambios" : "Crear cupón"}
        </button>
        <Feedback message={message} />
      </div>
    </form>
  );
}

export function CouponEditor({ coupon }: { coupon: CouponRow }) {
  const [open, setOpen] = useState(false);
  return open ? (
    <div className="grid gap-2 border-t border-linea-suave pt-3">
      <CouponForm coupon={coupon} onDone={() => setOpen(false)} />
      <button type="button" className={buttonClass.link} onClick={() => setOpen(false)}>
        Cerrar
      </button>
    </div>
  ) : (
    <button type="button" className={buttonClass.link} onClick={() => setOpen(true)}>
      Editar
    </button>
  );
}

/* ───────────── Envíos ───────────── */

type Rate = {
  zone: string;
  label: string;
  priceCop: number;
  daysMin: number;
  daysMax: number;
  municipalities: string[];
};

export function ShippingForm({
  initial,
}: {
  initial: { freeShippingFromCop: number; rates: Rate[] };
}) {
  const [v, setV] = useState(initial);
  const { pending, message, run } = useSave();
  const setRate = (i: number, patch: Partial<Rate>) =>
    setV({ ...v, rates: v.rates.map((r, k) => (k === i ? { ...r, ...patch } : r)) });
  return (
    <form
      className="grid gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveShippingAction(v), "Envíos guardados. La tienda ya los usa.");
      }}
    >
      <Card title="Envío gratis">
        <Num
          label="Gratis desde (COP, productos con descuento)"
          value={v.freeShippingFromCop}
          step={10000}
          suffix={formatCOP(v.freeShippingFromCop || 0)}
          onChange={(n) => setV({ ...v, freeShippingFromCop: n })}
        />
      </Card>
      {v.rates.map((r, i) => (
        <Card key={r.zone} title={`Zona: ${r.zone}`}>
          <div className="grid gap-3 sm:grid-cols-4">
            <label className="grid gap-1 text-xs sm:col-span-2">
              Nombre visible
              <input
                className={inputClass}
                value={r.label}
                onChange={(e) => setRate(i, { label: e.target.value })}
              />
            </label>
            <Num
              label="Tarifa (COP)"
              value={r.priceCop}
              step={100}
              onChange={(n) => setRate(i, { priceCop: n })}
            />
            <div className="grid grid-cols-2 gap-2">
              <Num
                label="Días mín."
                value={r.daysMin}
                onChange={(n) => setRate(i, { daysMin: n })}
              />
              <Num
                label="Días máx."
                value={r.daysMax}
                onChange={(n) => setRate(i, { daysMax: n })}
              />
            </div>
            {r.municipalities.length > 0 || r.zone !== "resto" ? (
              <label className="grid gap-1 text-xs sm:col-span-4">
                Municipios (códigos DANE separados por coma)
                <textarea
                  rows={2}
                  className={`${inputClass} h-auto py-2 font-mono text-xs`}
                  defaultValue={r.municipalities.join(", ")}
                  onBlur={(e) =>
                    setRate(i, {
                      municipalities: e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                />
              </label>
            ) : (
              <p className="text-xs text-texto-suave sm:col-span-4">
                Zona por defecto: todos los municipios que no estén en otra zona.
              </p>
            )}
          </div>
        </Card>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        <button className={buttonClass.primary} disabled={pending}>
          {pending ? "Guardando…" : "Guardar envíos"}
        </button>
        <Feedback message={message} />
      </div>
    </form>
  );
}
