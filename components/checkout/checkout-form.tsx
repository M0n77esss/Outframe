"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState, useTransition, type ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { createOrderAction } from "@/app/(tienda)/checkout/actions";
import { Checkbox, Field, Input, Select, describedBy } from "@/components/account/field";
import { addressSchema } from "@/lib/account/address-schema";
import { track } from "@/lib/analytics/events";
import { useCart } from "@/lib/cart/store";
import type { CartNotice } from "@/lib/cart/types";
import { DEPARTMENTS, findDepartment, placeLabel } from "@/lib/geo/colombia";
import { formatCOP, formatNumber } from "@/lib/money";
import { contactSchema } from "@/lib/orders/checkout-schema";
import type { ShippingQuote } from "@/lib/shipping/zones";
import { cn } from "@/lib/utils";

type ContactIn = z.input<typeof contactSchema>;
type ContactOut = z.output<typeof contactSchema>;
type AddressIn = z.input<typeof addressSchema>;
type AddressOut = z.output<typeof addressSchema>;

export type CheckoutAddress = {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  departmentCode: string;
  municipalityCode: string;
  neighborhood: string;
  addressLine: string;
  isDefault: boolean;
};

type Props = {
  signedIn: boolean;
  contact: { email: string; fullName: string; phone: string; documentId: string };
  addresses: CheckoutAddress[];
  provider: "wompi" | "mercadopago";
};

type QuotePoints = {
  available: number;
  max: number;
  used: number;
  discountCop: number;
  earn: number;
  pointValueCop: number;
  tier: { key: string; name: string };
};
type Quote = {
  shipping: ShippingQuote | null;
  totalCop: number;
  productsCop: number;
  points: QuotePoints;
};

const METHODS = ["Tarjeta", "PSE", "Nequi", "Botón Bancolombia"];

/**
 * Checkout en una sola página: 1) Contacto 2) Envío 3) Pago, plegables, con el resumen fijo.
 * El navegador NUNCA calcula montos: el resumen muestra la cotización del servidor y, al pagar, el
 * servidor vuelve a cotizar, aparta el stock 30 minutos y firma el link de la pasarela.
 */
export function CheckoutForm({ signedIn, contact, addresses, provider }: Props) {
  const ready = useCart((s) => s.ready);
  const priced = useCart((s) => s.priced);
  const lines = useCart((s) => s.lines);
  const couponCode = useCart((s) => s.couponCode);
  const sampleVariantId = useCart((s) => s.sampleVariantId);
  const notices = useCart((s) => s.notices);
  const sync = useCart((s) => s.sync);
  const clearAfterOrder = useCart((s) => s.clearAfterOrder);

  const [open, setOpen] = useState<1 | 2 | 3>(1);
  const [contactDone, setContactDone] = useState<ContactOut | null>(null);
  const [shippingDone, setShippingDone] = useState<
    { addressId: string } | { address: AddressOut; saveToAccount: boolean } | null
  >(null);
  const [municipality, setMunicipality] = useState<string | null>(
    addresses.find((a) => a.isDefault)?.municipalityCode ?? null,
  );
  const [quote, setQuote] = useState<Quote | null>(null);
  /** Puntos Outspace que el cliente quiere usar (el servidor los ajusta al máximo del 30 %). */
  const [pointsToUse, setPointsToUse] = useState(0);
  const [serverNotices, setServerNotices] = useState<CartNotice[]>([]);
  const [checked, setChecked] = useState(false);

  // Al abrir el checkout se revalidan precios y stock en el servidor.
  useEffect(() => {
    if (!ready) return;
    void sync(true).then(() => setChecked(true));
  }, [ready, sync]);

  // Cotización del envío y el total cada vez que cambia el carrito o el municipio.
  const requestId = useRef(0);
  useEffect(() => {
    if (!checked || !priced) return;
    const id = ++requestId.current;
    void fetch("/api/checkout/cotizar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cart: { lines, couponCode, sampleVariantId },
        municipalityCode: municipality,
        pointsToUse,
      }),
    })
      .then(
        (r) =>
          r.json() as Promise<{
            shipping: ShippingQuote | null;
            totalCop: number;
            priced: { totalCop: number };
            points: QuotePoints;
          }>,
      )
      .then((q) => {
        if (id === requestId.current)
          setQuote({
            shipping: q.shipping,
            totalCop: q.totalCop,
            productsCop: q.priced.totalCop,
            points: q.points,
          });
      })
      .catch(() => undefined);
  }, [checked, priced, lines, couponCode, sampleVariantId, municipality, pointsToUse]);

  // Analítica: begin_checkout una vez, con el carrito ya cotizado por el servidor.
  const checkoutTracked = useRef(false);
  useEffect(() => {
    if (!checked || !priced || priced.lines.length === 0 || checkoutTracked.current) return;
    checkoutTracked.current = true;
    track({
      name: "begin_checkout",
      value: priced.totalCop,
      coupon: priced.coupon?.code,
      items: priced.lines.map((l) => ({
        item_id: l.slug,
        item_name: l.name,
        item_brand: l.brand,
        item_variant: [l.colorName, l.size].filter(Boolean).join(" / "),
        price: l.unitPriceCop,
        quantity: l.quantity,
      })),
    });
  }, [checked, priced]);

  if (!checked || !priced) {
    return (
      <p role="status" className="font-etiqueta text-texto-suave">
        [ Revisando precios y disponibilidad… ]
      </p>
    );
  }
  if (priced.lines.length === 0) {
    return (
      <div className="grid gap-4">
        <p className="text-base">No tienes productos para pagar.</p>
        <Link href="/tienda" className="font-titular underline underline-offset-4">
          Ir a la tienda →
        </Link>
      </div>
    );
  }

  const shownNotices = [...notices.filter((n) => n.kind !== "cupon"), ...serverNotices];

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-12">
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-4">
        {shownNotices.length > 0 ? (
          <div
            role="alert"
            data-testid="avisos-checkout"
            className="grid gap-2 border-l-4 border-azul-cielo bg-niebla p-4 text-negro"
          >
            <p className="font-titular text-sm">Revisamos tu carrito y algo cambió:</p>
            <ul className="grid list-disc gap-1 pl-5 text-sm">
              {shownNotices.map((n, i) => (
                <li key={i}>{n.message}</li>
              ))}
            </ul>
            <Link href="/carrito" className="font-etiqueta underline underline-offset-4">
              Revisar mi carrito
            </Link>
          </div>
        ) : (
          <p role="status" className="font-etiqueta whitespace-normal text-acento-texto">
            [ Precios y disponibilidad confirmados ]
          </p>
        )}

        <Step
          n={1}
          title="Contacto"
          open={open === 1}
          done={!!contactDone}
          summary={
            contactDone && `${contactDone.fullName} · ${contactDone.email} · ${contactDone.phone}`
          }
          onEdit={() => setOpen(1)}
        >
          <ContactStep
            defaults={contact}
            signedIn={signedIn}
            onDone={(c) => {
              setContactDone(c);
              setOpen(2);
            }}
          />
        </Step>

        <Step
          n={2}
          title="Envío"
          open={open === 2}
          done={!!shippingDone}
          summary={
            shippingDone &&
            quote?.shipping &&
            `${quote.shipping.label} · ${shippingLabel(shippingDone, addresses)}`
          }
          onEdit={() => contactDone && setOpen(2)}
        >
          <ShippingStep
            addresses={addresses}
            signedIn={signedIn}
            recipient={contactDone?.fullName ?? contact.fullName}
            phone={contactDone?.phone ?? contact.phone}
            quote={quote?.shipping ?? null}
            onMunicipality={setMunicipality}
            onDone={(s) => {
              setShippingDone(s);
              setOpen(3);
            }}
          />
        </Step>

        <Step
          n={3}
          title="Pago"
          open={open === 3}
          done={false}
          onEdit={() => contactDone && shippingDone && setOpen(3)}
        >
          <PaymentStep
            provider={provider}
            total={quote?.totalCop ?? null}
            points={signedIn ? (quote?.points ?? null) : null}
            pointsToUse={pointsToUse}
            onPointsChange={setPointsToUse}
            onPay={async (acceptTerms) => {
              setServerNotices([]);
              const res = await createOrderAction({
                contact: contactDone!,
                shipping: shippingDone!,
                acceptTerms: acceptTerms as true,
                pointsToUse: quote?.points.used ?? 0,
                cart: { lines, couponCode, sampleVariantId },
              });
              if (!res.ok) {
                if (res.notices?.length) {
                  setServerNotices(res.notices);
                  void sync();
                }
                return res.error;
              }
              clearAfterOrder();
              window.location.assign(res.paymentUrl);
              return null;
            }}
          />
        </Step>
      </div>

      <Summary quote={quote} />
    </div>
  );
}

function shippingLabel(
  s: { addressId: string } | { address: AddressOut },
  addresses: CheckoutAddress[],
): string {
  if ("addressId" in s) {
    const a = addresses.find((x) => x.id === s.addressId);
    return a ? `${a.addressLine}, ${placeLabel(a.departmentCode, a.municipalityCode)}` : "";
  }
  return `${s.address.addressLine}, ${placeLabel(s.address.departmentCode, s.address.municipalityCode)}`;
}

/* ───────────── Paso plegable ───────────── */

function Step({
  n,
  title,
  open,
  done,
  summary,
  onEdit,
  children,
}: {
  n: number;
  title: string;
  open: boolean;
  done: boolean;
  summary?: ReactNode;
  onEdit: () => void;
  children: ReactNode;
}) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      data-testid={`paso-${n}`}
      className={cn("border-2 transition-colors", open ? "border-linea" : "border-linea-suave")}
    >
      <header className="flex items-center justify-between gap-4 px-5 py-4">
        <h2 id={headingId} className="flex items-baseline gap-3 font-titular text-lg">
          <span
            className={cn("font-mono text-sm", done ? "text-acento-texto" : "text-texto-suave")}
          >
            {String(n).padStart(2, "0")} —
          </span>
          {title}
          {done && !open && <span className="sr-only">(completo)</span>}
        </h2>
        {done && !open && (
          <button
            type="button"
            onClick={onEdit}
            className="font-etiqueta underline underline-offset-4 hover:text-acento-texto"
          >
            Editar
          </button>
        )}
      </header>
      {!open && done && summary && (
        <p className="-mt-2 truncate px-5 pb-4 text-sm text-texto-suave">{summary}</p>
      )}
      {open && (
        <div className="px-5 pb-6 motion-ok:animate-[linea-sube_450ms_var(--ease-out-expo)]">
          {children}
        </div>
      )}
    </section>
  );
}

/* ───────────── 1 · Contacto ───────────── */

function ContactStep({
  defaults,
  signedIn,
  onDone,
}: {
  defaults: Props["contact"];
  signedIn: boolean;
  onDone: (c: ContactOut) => void;
}) {
  const ids = { email: useId(), name: useId(), phone: useId(), doc: useId() };
  const form = useForm<ContactIn, unknown, ContactOut>({
    resolver: zodResolver(contactSchema),
    defaultValues: defaults,
  });
  const { errors } = form.formState;
  const aria = (id: string, msg?: string, hint?: boolean) => ({
    "aria-invalid": msg ? true : undefined,
    "aria-describedby": describedBy(id, msg, hint),
  });
  return (
    <form onSubmit={form.handleSubmit(onDone)} noValidate className="grid gap-5">
      {!signedIn && (
        <p className="text-sm text-texto-suave">
          ¿Ya tienes cuenta?{" "}
          <Link
            href="/entrar?siguiente=%2Fcheckout"
            className="font-semibold text-texto underline underline-offset-2"
          >
            Entra
          </Link>{" "}
          y usa tus direcciones. También puedes comprar como invitado.
        </p>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          id={ids.email}
          label="Correo"
          hint="Aquí te llega la confirmación."
          error={errors.email?.message}
          className="sm:col-span-2"
        >
          <Input
            id={ids.email}
            type="email"
            autoComplete="email"
            inputMode="email"
            {...form.register("email")}
            {...aria(ids.email, errors.email?.message, true)}
          />
        </Field>
        <Field id={ids.name} label="Nombre y apellido" error={errors.fullName?.message}>
          <Input
            id={ids.name}
            autoComplete="name"
            {...form.register("fullName")}
            {...aria(ids.name, errors.fullName?.message)}
          />
        </Field>
        <Field id={ids.phone} label="Celular" error={errors.phone?.message}>
          <Input
            id={ids.phone}
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="300 123 4567"
            {...form.register("phone")}
            {...aria(ids.phone, errors.phone?.message)}
          />
        </Field>
        <Field
          id={ids.doc}
          label="Cédula"
          optional
          hint="Para tu factura electrónica."
          error={errors.documentId?.message}
        >
          <Input
            id={ids.doc}
            inputMode="numeric"
            {...form.register("documentId")}
            {...aria(ids.doc, errors.documentId?.message, true)}
          />
        </Field>
      </div>
      <ContinueButton>Continuar al envío</ContinueButton>
    </form>
  );
}

/* ───────────── 2 · Envío ───────────── */

function ShippingStep({
  addresses,
  signedIn,
  recipient,
  phone,
  quote,
  onMunicipality,
  onDone,
}: {
  addresses: CheckoutAddress[];
  signedIn: boolean;
  recipient: string;
  phone: string;
  quote: ShippingQuote | null;
  onMunicipality: (code: string | null) => void;
  onDone: (s: { addressId: string } | { address: AddressOut; saveToAccount: boolean }) => void;
}) {
  const [choice, setChoice] = useState<string>(
    addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id ?? "nueva",
  );
  const [save, setSave] = useState(true);
  const f = {
    dep: useId(),
    mun: useId(),
    hood: useId(),
    line: useId(),
    notes: useId(),
    rec: useId(),
    phone: useId(),
    save: useId(),
  };
  const form = useForm<AddressIn, unknown, AddressOut>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      label: "Envío",
      recipient,
      phone,
      departmentCode: "",
      municipalityCode: "",
      neighborhood: "",
      addressLine: "",
      notes: "",
    },
  });
  const { errors } = form.formState;
  const department = useWatch({ control: form.control, name: "departmentCode" });
  const municipalityCode = useWatch({ control: form.control, name: "municipalityCode" });
  const municipalities = findDepartment(department)?.municipalities ?? [];

  // Bogotá tiene un solo municipio: se elige solo.
  useEffect(() => {
    const only = findDepartment(department)?.municipalities;
    if (only?.length === 1)
      form.setValue("municipalityCode", only[0]![0], { shouldValidate: true });
  }, [department, form]);

  // El resumen recalcula el envío con el municipio elegido.
  useEffect(() => {
    if (choice === "nueva") onMunicipality(municipalityCode || null);
    else onMunicipality(addresses.find((a) => a.id === choice)?.municipalityCode ?? null);
  }, [choice, municipalityCode, addresses, onMunicipality]);

  const aria = (id: string, msg?: string) => ({
    "aria-invalid": msg ? true : undefined,
    "aria-describedby": describedBy(id, msg),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (choice !== "nueva") return onDone({ addressId: choice });
    void form.handleSubmit((address) => onDone({ address, saveToAccount: signedIn && save }))();
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      {addresses.length > 0 && (
        <fieldset className="grid gap-3">
          <legend className="mb-2 font-etiqueta text-texto-suave">Tus direcciones</legend>
          {[...addresses, null].map((a) => {
            const value = a?.id ?? "nueva";
            return (
              <label
                key={value}
                className={cn(
                  "flex cursor-pointer items-start gap-3 border-2 p-4 text-sm",
                  choice === value ? "border-azul-medio" : "border-linea-suave",
                )}
              >
                <input
                  type="radio"
                  name="direccion"
                  value={value}
                  checked={choice === value}
                  onChange={() => setChoice(value)}
                  className="mt-0.5 size-5 accent-azul-medio"
                />
                {a ? (
                  <span>
                    <strong className="font-titular">{a.label}</strong> · {a.recipient}
                    <span className="block">
                      {a.addressLine}, {a.neighborhood} ·{" "}
                      {placeLabel(a.departmentCode, a.municipalityCode)}
                    </span>
                  </span>
                ) : (
                  <span className="font-titular">Otra dirección</span>
                )}
              </label>
            );
          })}
        </fieldset>
      )}

      {choice === "nueva" && (
        <div className="grid gap-5 sm:grid-cols-2" data-testid="direccion-nueva">
          <Field id={f.dep} label="Departamento" error={errors.departmentCode?.message}>
            <Select
              id={f.dep}
              autoComplete="address-level1"
              {...form.register("departmentCode", {
                onChange: () => form.setValue("municipalityCode", ""),
              })}
              {...aria(f.dep, errors.departmentCode?.message)}
            >
              <option value="">Elige…</option>
              {DEPARTMENTS.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field id={f.mun} label="Municipio" error={errors.municipalityCode?.message}>
            <Select
              id={f.mun}
              autoComplete="address-level2"
              disabled={!department}
              {...form.register("municipalityCode")}
              {...aria(f.mun, errors.municipalityCode?.message)}
            >
              <option value="">{department ? "Elige…" : "Primero el departamento"}</option>
              {municipalities.map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            id={f.line}
            label="Dirección"
            error={errors.addressLine?.message}
            className="sm:col-span-2"
          >
            <Input
              id={f.line}
              autoComplete="street-address"
              placeholder="Calle 45 # 12-30, apto 501"
              {...form.register("addressLine")}
              {...aria(f.line, errors.addressLine?.message)}
            />
          </Field>
          <Field id={f.hood} label="Barrio" error={errors.neighborhood?.message}>
            <Input
              id={f.hood}
              {...form.register("neighborhood")}
              {...aria(f.hood, errors.neighborhood?.message)}
            />
          </Field>
          <Field id={f.notes} label="Indicaciones" optional error={errors.notes?.message}>
            <Input
              id={f.notes}
              placeholder="Torre, portería…"
              {...form.register("notes")}
              {...aria(f.notes, errors.notes?.message)}
            />
          </Field>
          <Field id={f.rec} label="Quién recibe" error={errors.recipient?.message}>
            <Input
              id={f.rec}
              autoComplete="name"
              {...form.register("recipient")}
              {...aria(f.rec, errors.recipient?.message)}
            />
          </Field>
          <Field id={f.phone} label="Celular de quien recibe" error={errors.phone?.message}>
            <Input
              id={f.phone}
              type="tel"
              inputMode="tel"
              {...form.register("phone")}
              {...aria(f.phone, errors.phone?.message)}
            />
          </Field>
          {signedIn && (
            <div className="sm:col-span-2">
              <Checkbox id={f.save} checked={save} onChange={(e) => setSave(e.target.checked)}>
                Guardar esta dirección en mi cuenta
              </Checkbox>
            </div>
          )}
        </div>
      )}

      <p className="text-sm" aria-live="polite" data-testid="envio-cotizado">
        {quote ? (
          <>
            <strong className="font-titular">{quote.label}:</strong>{" "}
            {quote.free ? (
              <>
                <s className="text-texto-suave">{formatCOP(quote.baseCop)}</s>{" "}
                <strong>¡Gratis!</strong>
              </>
            ) : (
              formatCOP(quote.costCop)
            )}{" "}
            · llega en{" "}
            {quote.daysMin === quote.daysMax
              ? quote.daysMin
              : `${quote.daysMin} a ${quote.daysMax}`}{" "}
            días hábiles
          </>
        ) : (
          <span className="text-texto-suave">Elige el municipio para calcular el envío.</span>
        )}
      </p>
      <ContinueButton>Continuar al pago</ContinueButton>
    </form>
  );
}

/* ───────────── 3 · Pago ───────────── */

function PaymentStep({
  provider,
  total,
  points,
  pointsToUse,
  onPointsChange,
  onPay,
}: {
  provider: "wompi" | "mercadopago";
  total: number | null;
  points: QuotePoints | null;
  pointsToUse: number;
  onPointsChange: (n: number) => void;
  onPay: (acceptTerms: boolean) => Promise<string | null>;
}) {
  const [accept, setAccept] = useState(false);
  const [error, setError] = useState("");
  const [termsError, setTermsError] = useState("");
  const [pending, start] = useTransition();
  const termsId = useId();

  return (
    <div className="grid gap-5">
      <div className="grid gap-2">
        <p className="text-sm">
          Pagas en {provider === "wompi" ? "Wompi (Bancolombia)" : "Mercado Pago"}, una pasarela
          certificada. Nunca vemos los datos de tu tarjeta.
        </p>
        <ul className="flex flex-wrap gap-2" aria-label="Medios de pago">
          {METHODS.map((m) => (
            <li key={m} className="rounded-pildora border border-linea px-3 py-1 font-etiqueta">
              {m}
            </li>
          ))}
        </ul>
      </div>

      {points && points.max > 0 && (
        <PointsSlider points={points} value={pointsToUse} onChange={onPointsChange} />
      )}

      <div className="grid gap-3 border-t border-linea-suave pt-5 text-sm">
        <Checkbox
          id={termsId}
          checked={accept}
          error={termsError || undefined}
          onChange={(e) => {
            setAccept(e.target.checked);
            setTermsError("");
          }}
        >
          Acepto los{" "}
          <Link
            href="/terminos-y-condiciones"
            target="_blank"
            className="underline underline-offset-2"
          >
            términos y condiciones
          </Link>{" "}
          y la{" "}
          <Link
            href="/tratamiento-de-datos"
            target="_blank"
            className="underline underline-offset-2"
          >
            política de tratamiento de datos
          </Link>
          .
        </Checkbox>
        <p className="text-xs text-texto-suave" data-testid="aviso-retracto">
          <strong className="text-texto">Derecho de retracto:</strong> puedes retractarte de tu
          compra dentro de los 5 días hábiles siguientes a recibirla (Ley 1480 de 2011, Estatuto del
          Consumidor). Por higiene no aplica a perfumes abiertos o sin sello.
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="border-l-4 border-azul-cielo bg-niebla px-4 py-3 text-sm text-negro"
        >
          {error}
        </p>
      )}
      <button
        type="button"
        disabled={pending || total === null}
        onClick={() => {
          if (!accept) {
            setTermsError("Acepta los términos y condiciones para pagar.");
            return;
          }
          setError("");
          start(async () => {
            const message = await onPay(true);
            if (message) setError(message);
          });
        }}
        className="flex h-16 items-center justify-center gap-3 bg-azul-cielo font-titular text-lg text-negro transition-colors hover:bg-negro hover:text-blanco disabled:opacity-50"
      >
        {pending
          ? "Abriendo la pasarela…"
          : total === null
            ? "Calculando…"
            : `Pagar ${formatCOP(total)}`}
      </button>
      <p className="font-etiqueta whitespace-normal text-texto-suave">
        [ Apartamos tus productos 30 minutos mientras pagas ]
      </p>
    </div>
  );
}

function ContinueButton({ children }: { children: ReactNode }) {
  return (
    <button
      type="submit"
      className="h-14 justify-self-start bg-texto px-8 font-titular text-sm text-fondo transition-colors hover:bg-azul-cielo hover:text-negro"
    >
      {children} →
    </button>
  );
}

/* ───────────── Resumen fijo ───────────── */

function Summary({ quote }: { quote: Quote | null }) {
  const priced = useCart((s) => s.priced)!;
  const shipping = quote?.shipping ?? null;
  const items = [
    ...priced.lines.map((l) => ({
      key: l.variantId,
      image: l.image,
      alt: l.imageAlt,
      name: l.name,
      detail: `${l.size} · ${l.quantity} × ${formatCOP(l.unitPriceCop)}`,
      total: formatCOP(l.lineTotalCop),
    })),
    ...(priced.sample.eligible && priced.sample.selected
      ? [
          {
            key: "muestra",
            image: priced.sample.selected.image,
            alt: "",
            name: `${priced.sample.selected.name} (muestra)`,
            detail: "Regalo",
            total: "Gratis",
          },
        ]
      : []),
  ];
  return (
    <aside
      aria-label="Resumen del pedido"
      className="grid content-start gap-4 bg-tinta-50 p-5 lg:sticky lg:top-28"
      data-testid="resumen-checkout"
    >
      <h2 className="font-titular text-sm">Tu pedido</h2>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-3">
        {items.map((l) => (
          <li key={l.key} className="flex items-center gap-3">
            <div className="relative size-14 shrink-0 overflow-hidden bg-niebla">
              {l.image && (
                <Image src={l.image} alt={l.alt} fill sizes="56px" className="object-cover" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-titular text-xs">{l.name}</p>
              <p className="font-etiqueta text-texto-suave">{l.detail}</p>
            </div>
            <p className="font-mono text-xs">{l.total}</p>
          </li>
        ))}
      </ul>
      <dl className="grid gap-2 border-t border-linea-suave pt-3 text-sm">
        <div className="flex justify-between">
          <dt>Subtotal</dt>
          <dd className="font-mono">{formatCOP(priced.subtotalCop)}</dd>
        </div>
        {priced.discountCop > 0 && (
          <div className="flex justify-between text-acento-texto">
            <dt>Descuento ({priced.coupon?.code})</dt>
            <dd className="font-mono">−{formatCOP(priced.discountCop)}</dd>
          </div>
        )}
        {quote && quote.points.discountCop > 0 && (
          <div className="flex justify-between text-acento-texto">
            <dt>Puntos Outspace ({formatNumber(quote.points.used)})</dt>
            <dd className="font-mono" data-testid="descuento-puntos">
              −{formatCOP(quote.points.discountCop)}
            </dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt>Envío</dt>
          <dd className="font-mono" data-testid="envio-checkout">
            {shipping
              ? shipping.free
                ? "Gratis"
                : formatCOP(shipping.costCop)
              : "Con tu dirección"}
          </dd>
        </div>
        <div className="flex justify-between border-t-2 border-linea pt-3 text-base">
          <dt className="font-titular">Total</dt>
          <dd className="font-mono font-bold" data-testid="total-checkout">
            {formatCOP(quote?.totalCop ?? priced.totalCop)}
          </dd>
        </div>
      </dl>
      <p className="text-sm">
        Con esta compra ganas{" "}
        <strong className="font-mono" data-testid="puntos-a-ganar">
          {formatNumber(quote?.points.earn ?? priced.points)} puntos Outspace
        </strong>
        .
      </p>
    </aside>
  );
}

/* ───────────── Canje de puntos ───────────── */

/**
 * "Usar X puntos = −$ Y": deslizador con relleno degradado (transform) y valor que salta.
 * El máximo ya viene limitado por el servidor (30 % de los productos y el saldo).
 */
function PointsSlider({
  points,
  value,
  onChange,
}: {
  points: QuotePoints;
  value: number;
  onChange: (n: number) => void;
}) {
  const id = useId();
  const [local, setLocal] = useState(Math.min(value, points.max));
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const shown = Math.min(local, points.max);
  const ratio = points.max ? shown / points.max : 0;
  // Pide la cotización al soltar o tras una pausa corta (no en cada píxel).
  const set = (n: number) => {
    setLocal(n);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onChange(n), 180);
  };
  return (
    <div
      className="grid gap-3 border-2 border-azul-medio bg-niebla/40 p-4"
      data-testid="canje-puntos"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor={id} className="font-titular text-sm">
          Usa tus puntos Outspace
        </label>
        <span className="font-etiqueta text-texto-suave">
          Tienes {formatNumber(points.available)} · máx. {formatNumber(points.max)} (30 %)
        </span>
      </div>
      <p className="font-titular text-xl" aria-live="polite" data-testid="valor-canje">
        Usar{" "}
        <span
          key={shown}
          className="inline-block font-mono motion-ok:animate-[tick_400ms_var(--ease-out-expo)]"
        >
          {formatNumber(shown)}
        </span>{" "}
        puntos ={" "}
        <span className="text-acento-texto">−{formatCOP(shown * points.pointValueCop)}</span>
      </p>
      <div className="relative h-8">
        <div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 overflow-hidden bg-tinta-100">
          <div
            className="h-full origin-left bg-degradado-horizontal transition-transform duration-150"
            style={{ transform: `scaleX(${ratio})` }}
          />
        </div>
        <input
          id={id}
          type="range"
          min={0}
          max={points.max}
          step={1}
          value={shown}
          onChange={(e) => set(Number(e.target.value))}
          aria-valuetext={`${formatNumber(shown)} puntos, descuento de ${formatCOP(shown * points.pointValueCop)}`}
          className="relative h-8 w-full cursor-pointer appearance-none bg-transparent accent-azul-medio"
        />
      </div>
      <div className="flex justify-between gap-3">
        <button
          type="button"
          onClick={() => set(0)}
          className="font-etiqueta underline underline-offset-4"
        >
          No usar
        </button>
        <button
          type="button"
          onClick={() => set(points.max)}
          className="font-etiqueta underline underline-offset-4"
        >
          Usar el máximo
        </button>
      </div>
    </div>
  );
}
