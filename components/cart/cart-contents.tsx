"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useState, type FormEvent } from "react";
import { LogoTexture } from "@/components/brand/logo";
import { IconMinus, IconPlus } from "@/components/ui/icons";
import type { PricedLine } from "@/lib/cart/types";
import { useCart } from "@/lib/cart/store";
import { formatCOP, formatNumber } from "@/lib/money";
import { cn } from "@/lib/utils";

type Variant = "drawer" | "page";

/** Contenido del carrito: lo usan el panel lateral y la página /carrito. Solo muestra totales del servidor. */
export function CartContents({
  variant,
  onNavigate,
}: {
  variant: Variant;
  onNavigate?: () => void;
}) {
  const priced = useCart((s) => s.priced);
  const lines = useCart((s) => s.lines);
  const ready = useCart((s) => s.ready);
  const pending = useCart((s) => s.pending);
  const error = useCart((s) => s.error);
  const activeCount = lines.filter((l) => !l.savedForLater).length;

  if (
    ready &&
    priced &&
    priced.lines.length === 0 &&
    priced.saved.length === 0 &&
    activeCount === 0
  ) {
    return <EmptyCart onNavigate={onNavigate} />;
  }
  if (!priced) {
    return <CartSkeleton />;
  }

  const page = variant === "page";
  return (
    <div
      className={cn(
        "grid grid-cols-[minmax(0,1fr)] gap-8",
        page && "lg:grid-cols-12 lg:items-start",
      )}
    >
      <div className={cn("grid gap-6", page && "lg:col-span-7")}>
        <Notices />
        {error && (
          <p role="alert" className="border-l-4 border-azul-cielo bg-tinta-50 px-4 py-3 text-sm">
            {error}
          </p>
        )}
        <FreeShippingBar />
        {priced.lines.length > 0 ? (
          <ul
            aria-label="Productos en tu carrito"
            className={cn("grid", pending && "opacity-70 transition-opacity")}
          >
            {priced.lines.map((l) => (
              <CartLine key={l.variantId} line={l} onNavigate={onNavigate} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-texto-suave">No tienes productos activos en el carrito.</p>
        )}
        {priced.saved.length > 0 && <SavedForLater lines={priced.saved} onNavigate={onNavigate} />}
        {page && <CompleteTheLook />}
      </div>
      <aside
        aria-label="Resumen del pedido"
        className={cn("grid gap-5", page && "lg:sticky lg:top-32 lg:col-span-5")}
      >
        <SampleOffer />
        <CouponField />
        <Summary variant={variant} onNavigate={onNavigate} />
        {!page && <CompleteTheLook compact />}
      </aside>
    </div>
  );
}

function Notices() {
  const notices = useCart((s) => s.notices);
  const shown = notices.filter((n) => n.kind !== "cupon");
  if (!shown.length) return null;
  return (
    <ul role="status" aria-label="Cambios en tu carrito" className="grid gap-2">
      {shown.map((n, i) => (
        <li key={i} className="border-l-4 border-azul-cielo bg-niebla px-4 py-3 text-sm text-negro">
          <span className="font-etiqueta">[ Revisamos tu carrito ]</span>
          <span className="mt-1 block">{n.message}</span>
        </li>
      ))}
    </ul>
  );
}

function FreeShippingBar() {
  const shipping = useCart((s) => s.priced?.shipping);
  if (!shipping) return null;
  return (
    <div className="grid gap-2">
      <p className="text-sm" aria-live="polite">
        {shipping.free ? (
          <strong className="font-titular">¡Tu envío es gratis!</strong>
        ) : (
          <>
            Te faltan <strong className="font-mono">{formatCOP(shipping.missingCop)}</strong> para
            el envío gratis.
          </>
        )}
      </p>
      <div
        role="progressbar"
        aria-label="Progreso hacia el envío gratis"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(shipping.progress * 100)}
        className="h-2 overflow-hidden bg-tinta-100"
      >
        <div
          className="h-full origin-left bg-degradado-horizontal transition-transform duration-700 ease-[var(--ease-out-expo)]"
          style={{ transform: `scaleX(${shipping.progress})` }}
        />
      </div>
    </div>
  );
}

function QuantityStepper({ line }: { line: PricedLine }) {
  const setQuantity = useCart((s) => s.setQuantity);
  return (
    <div
      className="flex items-center border border-linea"
      role="group"
      aria-label={`Cantidad de ${line.name}`}
    >
      <button
        type="button"
        onClick={() => setQuantity(line.variantId, line.quantity - 1)}
        disabled={line.quantity <= 1}
        className="grid size-9 place-items-center hover:bg-tinta-50 disabled:opacity-30"
        aria-label="Quitar una unidad"
      >
        <IconMinus size={16} />
      </button>
      <span className="w-8 text-center font-mono text-sm tabular-nums" aria-live="polite">
        {line.quantity}
      </span>
      <button
        type="button"
        onClick={() => setQuantity(line.variantId, line.quantity + 1)}
        disabled={line.quantity >= line.maxQuantity}
        className="grid size-9 place-items-center hover:bg-tinta-50 disabled:opacity-30"
        aria-label="Añadir una unidad"
      >
        <IconPlus size={16} />
      </button>
    </div>
  );
}

function CartLine({ line, onNavigate }: { line: PricedLine; onNavigate?: () => void }) {
  const remove = useCart((s) => s.remove);
  const saveForLater = useCart((s) => s.saveForLater);
  const changeVariant = useCart((s) => s.changeVariant);
  const sizeId = useId();
  const multipleSizes = line.sizes.length > 1;

  return (
    <li
      className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-4 border-b border-linea-suave py-5 first:pt-0"
      data-testid="linea-carrito"
    >
      <Link
        href={`/producto/${line.slug}`}
        onClick={onNavigate}
        className="relative block aspect-[4/5] overflow-hidden bg-tinta-50 [--corte:0.6rem] esquina-cortada"
      >
        {line.image && (
          <Image src={line.image} alt={line.imageAlt} fill sizes="88px" className="object-cover" />
        )}
      </Link>
      <div className="grid min-w-0 gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-etiqueta text-texto-suave">{line.brand}</p>
            <Link
              href={`/producto/${line.slug}`}
              onClick={onNavigate}
              className="mt-0.5 block font-titular text-sm leading-tight hover:text-acento-texto"
            >
              {line.name}
            </Link>
            <p className="mt-1 text-xs text-texto-suave">{line.colorName}</p>
          </div>
          <p className="shrink-0 text-right font-mono text-sm tabular-nums">
            {formatCOP(line.lineTotalCop)}
            {line.quantity > 1 && (
              <span className="block text-[11px] text-texto-suave">
                {formatCOP(line.unitPriceCop)} c/u
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {multipleSizes ? (
            <label htmlFor={sizeId} className="flex items-center gap-2 font-etiqueta">
              Talla
              <select
                id={sizeId}
                value={line.variantId}
                onChange={(e) => changeVariant(line.variantId, e.target.value)}
                className="h-9 border border-linea bg-fondo px-2 font-mono text-sm"
              >
                {line.sizes.map((s) => (
                  <option
                    key={s.variantId}
                    value={s.variantId}
                    disabled={s.stock === 0 && s.variantId !== line.variantId}
                  >
                    {s.size}
                    {s.stock === 0 ? " (agotada)" : ""}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <span className="font-etiqueta text-texto-suave">{line.size}</span>
          )}
          <QuantityStepper line={line} />
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 font-etiqueta">
          <button
            type="button"
            onClick={() => saveForLater(line.variantId, true)}
            className="underline underline-offset-4 hover:text-acento-texto"
          >
            Guardar para después
          </button>
          <button
            type="button"
            onClick={() => remove(line.variantId)}
            className="underline underline-offset-4 hover:text-acento-texto"
          >
            Quitar
          </button>
        </div>
      </div>
    </li>
  );
}

function SavedForLater({ lines, onNavigate }: { lines: PricedLine[]; onNavigate?: () => void }) {
  const saveForLater = useCart((s) => s.saveForLater);
  const remove = useCart((s) => s.remove);
  return (
    <section aria-labelledby="guardados" className="grid gap-3 border-t-2 border-linea pt-5">
      <h3 id="guardados" className="font-etiqueta text-texto-suave">
        Guardado para después ({lines.length})
      </h3>
      <ul className="grid gap-3">
        {lines.map((l) => (
          <li key={l.variantId} className="flex items-center gap-3">
            <Link
              href={`/producto/${l.slug}`}
              onClick={onNavigate}
              className="relative block size-14 shrink-0 overflow-hidden bg-tinta-50"
            >
              {l.image && (
                <Image src={l.image} alt={l.imageAlt} fill sizes="56px" className="object-cover" />
              )}
            </Link>
            <div className="min-w-0 flex-1">
              <p className="truncate font-titular text-xs">{l.name}</p>
              <p className="font-etiqueta text-texto-suave">
                {l.size} · {l.stock > 0 ? formatCOP(l.unitPriceCop) : "Agotado"}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1 font-etiqueta">
              {l.stock > 0 && (
                <button
                  type="button"
                  onClick={() => saveForLater(l.variantId, false)}
                  className="underline underline-offset-4 hover:text-acento-texto"
                >
                  Mover al carrito
                </button>
              )}
              <button
                type="button"
                onClick={() => remove(l.variantId)}
                className="text-texto-suave underline underline-offset-4"
              >
                Quitar
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function SampleOffer() {
  const sample = useCart((s) => s.priced?.sample);
  const select = useCart((s) => s.selectSample);
  // Optimista: la opción se marca al instante; el servidor confirma (o la quita con un aviso).
  const chosen = useCart((s) => s.sampleVariantId);
  const hasLines = useCart((s) => (s.priced?.lines.length ?? 0) > 0);
  if (!sample || !hasLines || !sample.options.length) return null;

  return (
    <section
      aria-labelledby="muestra"
      className="grano relative isolate overflow-hidden bg-azul-profundo p-4 text-blanco"
    >
      <h3 id="muestra" className="font-titular text-sm">
        Muestra de perfume gratis
      </h3>
      {!sample.eligible ? (
        <p className="mt-1 text-sm">
          Te faltan <strong className="font-mono">{formatCOP(sample.missingCop)}</strong> para
          elegir una muestra de perfume de regalo.
        </p>
      ) : (
        <fieldset className="mt-3">
          <legend className="text-sm">Elige la tuya (va de regalo con tu pedido):</legend>
          <div className="mt-2 grid gap-2">
            {sample.options.map((o) => (
              <label
                key={o.variantId}
                className="flex cursor-pointer items-center gap-3 bg-blanco/10 px-3 py-2 text-sm has-checked:bg-blanco has-checked:text-negro"
              >
                <input
                  type="radio"
                  name="muestra"
                  checked={chosen === o.variantId}
                  onChange={() => select(o.variantId)}
                  className="accent-negro"
                />
                <span className="font-etiqueta">{o.brand}</span>
                <span className="truncate">{o.name}</span>
              </label>
            ))}
            {sample.selected && (
              <button
                type="button"
                onClick={() => select(null)}
                className="justify-self-start font-etiqueta underline underline-offset-4"
              >
                No quiero muestra
              </button>
            )}
          </div>
        </fieldset>
      )}
    </section>
  );
}

function CouponField() {
  const coupon = useCart((s) => s.priced?.coupon ?? null);
  const couponError = useCart((s) => s.priced?.couponError ?? null);
  const couponCode = useCart((s) => s.couponCode);
  const apply = useCart((s) => s.applyCoupon);
  const pending = useCart((s) => s.pending);
  const [value, setValue] = useState("");
  const id = useId();
  const msgId = useId();

  function submit(e: FormEvent) {
    e.preventDefault();
    if (value.trim()) apply(value);
  }

  if (coupon) {
    return (
      <div className="flex items-center justify-between gap-3 border-2 border-dashed border-azul-medio px-4 py-3">
        <p className="text-sm">
          <span className="font-etiqueta text-acento-texto">[ {coupon.code} ]</span>{" "}
          <span className="block">{coupon.label}</span>
        </p>
        <button
          type="button"
          onClick={() => apply(null)}
          className="font-etiqueta underline underline-offset-4"
        >
          Quitar
        </button>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="grid gap-2">
      <label htmlFor={id} className="font-etiqueta text-texto-suave">
        ¿Tienes un cupón?
      </label>
      <div className="flex">
        <input
          id={id}
          value={value}
          onChange={(e) => setValue(e.target.value.toUpperCase())}
          placeholder="CÓDIGO"
          autoComplete="off"
          aria-describedby={msgId}
          aria-invalid={couponError ? true : undefined}
          className="h-11 min-w-0 flex-1 border border-linea bg-fondo px-3 font-mono text-sm uppercase"
        />
        <button
          type="submit"
          disabled={pending}
          className="h-11 bg-texto px-4 font-titular text-xs text-fondo hover:bg-azul-cielo hover:text-negro disabled:opacity-50"
        >
          Aplicar
        </button>
      </div>
      <p id={msgId} role="status" className="min-h-4 text-xs text-acento-texto">
        {couponCode && couponError ? couponError : ""}
      </p>
    </form>
  );
}

function Summary({ variant, onNavigate }: { variant: Variant; onNavigate?: () => void }) {
  const priced = useCart((s) => s.priced)!;
  const pending = useCart((s) => s.pending);
  const empty = priced.lines.length === 0;
  return (
    <section
      aria-labelledby="resumen"
      className="grid gap-3 bg-tinta-50 p-5"
      data-testid="resumen-carrito"
    >
      <h3 id="resumen" className="font-titular text-sm">
        Resumen
      </h3>
      <dl className="grid gap-2 text-sm">
        <div className="flex justify-between">
          <dt>
            Subtotal ({priced.itemCount} {priced.itemCount === 1 ? "producto" : "productos"})
          </dt>
          <dd className="font-mono tabular-nums">{formatCOP(priced.subtotalCop)}</dd>
        </div>
        {priced.discountCop > 0 && (
          <div className="flex justify-between text-acento-texto">
            <dt>Descuento ({priced.coupon?.code})</dt>
            <dd className="font-mono tabular-nums">-{formatCOP(priced.discountCop)}</dd>
          </div>
        )}
        {priced.sample.selected && (
          <div className="flex justify-between">
            <dt>Muestra {priced.sample.selected.name.split(" ").slice(0, 2).join(" ")}</dt>
            <dd className="font-mono">Gratis</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt>Envío</dt>
          <dd className="font-mono">{priced.shipping.free ? "Gratis" : "Se calcula al pagar"}</dd>
        </div>
        <div className="flex items-baseline justify-between border-t-2 border-linea pt-3 text-base">
          <dt className="font-titular">Total</dt>
          <dd
            className="font-mono text-lg font-bold tabular-nums"
            data-testid="total-carrito"
            aria-live="polite"
          >
            {formatCOP(priced.totalCop)}
          </dd>
        </div>
      </dl>
      {priced.points > 0 && (
        <p className="text-sm">
          Con esta compra ganas{" "}
          <strong className="font-mono text-acento-texto">
            {formatNumber(priced.points)} puntos Outspace
          </strong>
          .
        </p>
      )}
      <Link
        href="/checkout"
        onClick={onNavigate}
        aria-disabled={empty || pending}
        className={cn(
          "group/boton mt-2 flex h-14 items-center justify-center gap-3 bg-azul-cielo font-titular text-negro transition-colors hover:bg-negro hover:text-blanco",
          (empty || pending) && "pointer-events-none opacity-50",
        )}
      >
        Ir a pagar{" "}
        <span aria-hidden="true" className="transition-transform group-hover/boton:translate-x-1">
          →
        </span>
      </Link>
      {variant === "drawer" && (
        <Link
          href="/carrito"
          onClick={onNavigate}
          className="text-center font-etiqueta underline underline-offset-4"
        >
          Ver carrito completo
        </Link>
      )}
      <p className="text-center font-etiqueta text-texto-suave">
        PSE · Nequi · Tarjeta · 100 % originales
      </p>
    </section>
  );
}

type Suggestion = {
  slug: string;
  name: string;
  brand: string;
  priceCop: number;
  image: string;
  quickAddVariantId: string | null;
};

function CompleteTheLook({ compact = false }: { compact?: boolean }) {
  const productIds = useCart((s) =>
    (s.priced?.lines ?? [])
      .map((l) => l.productId)
      .sort()
      .join(","),
  );
  const add = useCart((s) => s.add);
  const [items, setItems] = useState<Suggestion[]>([]);

  useEffect(() => {
    if (!productIds) return;
    let cancelled = false;
    fetch(`/api/carrito/sugerencias?productos=${productIds}`)
      .then((r) => r.json() as Promise<Suggestion[]>)
      .then((data) => !cancelled && setItems(data))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [productIds]);

  if (!productIds || !items.length) return null;
  return (
    <section aria-labelledby="look-carrito" className="grid gap-3">
      <h3 id="look-carrito" className="font-titular text-sm">
        Completa el look
      </h3>
      <ul className={cn("grid gap-3", compact ? "grid-cols-3" : "grid-cols-3")}>
        {items.map((s) => (
          <li key={s.slug} className="grid gap-1">
            <Link
              href={`/producto/${s.slug}`}
              className="relative block aspect-[4/5] overflow-hidden bg-tinta-50"
            >
              {s.image && (
                <Image src={s.image} alt={s.name} fill sizes="120px" className="object-cover" />
              )}
            </Link>
            <p className="truncate font-etiqueta text-texto-suave">{s.brand}</p>
            <p className="line-clamp-2 text-xs leading-tight font-semibold">{s.name}</p>
            <p className="font-mono text-xs">{formatCOP(s.priceCop)}</p>
            {s.quickAddVariantId ? (
              <button
                type="button"
                onClick={() => add(s.quickAddVariantId!, 1, s.priceCop)}
                className="justify-self-start font-etiqueta underline underline-offset-4 hover:text-acento-texto"
              >
                + Añadir
              </button>
            ) : (
              <Link
                href={`/producto/${s.slug}`}
                className="font-etiqueta underline underline-offset-4"
              >
                Elegir talla
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function EmptyCart({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="grid place-items-center gap-6 py-10 text-center">
      <div className="w-48 motion-ok:animate-[flota_5s_ease-in-out_infinite]" aria-hidden="true">
        <LogoTexture name="figura-azul" alt="" sizes="192px" />
      </div>
      <div>
        <p className="font-titular text-titulo">Tu carrito está vacío.</p>
        <p className="mt-2 text-sm text-texto-suave">
          Nada te detiene: sal de tu espacio y llénalo.
        </p>
      </div>
      <Link
        href="/tienda?orden=mas-pedido"
        onClick={onNavigate}
        className="flex h-14 items-center gap-3 bg-azul-cielo px-8 font-titular text-negro hover:bg-negro hover:text-blanco"
      >
        Ver lo más vendido →
      </Link>
    </div>
  );
}

function CartSkeleton() {
  return (
    <div className="grid gap-4" aria-busy="true" aria-label="Cargando tu carrito">
      {[0, 1].map((i) => (
        <div key={i} className="grid grid-cols-[5.5rem_1fr] gap-4">
          <div className="aspect-[4/5] animate-pulse bg-tinta-100 motion-reduce:animate-none" />
          <div className="grid content-start gap-2">
            <div className="h-3 w-1/3 bg-tinta-100" />
            <div className="h-4 w-2/3 bg-tinta-100" />
          </div>
        </div>
      ))}
    </div>
  );
}
