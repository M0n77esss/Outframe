"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import {
  deleteAddressAction,
  saveAddressAction,
  setDefaultAddressAction,
} from "@/app/(tienda)/cuenta/actions";
import { addressSchema } from "@/lib/account/address-schema";
import { DEPARTMENTS, findDepartment, placeLabel } from "@/lib/geo/colombia";
import { Checkbox, Field, Input, Select, describedBy } from "./field";
import { applyServerErrors } from "./form-errors";

type In = z.input<typeof addressSchema>;
type Out = z.output<typeof addressSchema>;

export type AddressView = {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  departmentCode: string;
  municipalityCode: string;
  neighborhood: string;
  addressLine: string;
  notes: string | null;
  isDefault: boolean;
};

const EMPTY: In = {
  label: "",
  recipient: "",
  phone: "",
  departmentCode: "",
  municipalityCode: "",
  neighborhood: "",
  addressLine: "",
  notes: "",
  isDefault: false,
};

/** Libreta de direcciones: lista, principal, editar, borrar y formulario con la lista DANE. */
export function AddressBook({
  addresses,
  defaultRecipient,
}: {
  addresses: AddressView[];
  defaultRecipient: string;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<AddressView | "nueva" | null>(
    addresses.length ? null : "nueva",
  );
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");

  function act(fn: () => Promise<{ ok: boolean; error?: string }>, ok: string) {
    start(async () => {
      const res = await fn();
      setMessage(res.ok ? ok : (res.error ?? "Algo falló."));
      router.refresh();
    });
  }

  return (
    <div className="grid gap-8">
      <p role="status" className="sr-only">
        {message}
      </p>
      {addresses.length > 0 && (
        <ul className="grid gap-4 md:grid-cols-2" data-testid="direcciones">
          {addresses.map((a) => (
            <li
              key={a.id}
              className="grid content-between gap-4 border-2 border-linea p-5 data-[principal=true]:border-azul-medio data-[principal=true]:shadow-[6px_6px_0_0_var(--color-azul-cielo)]"
              data-principal={a.isDefault}
            >
              <div className="grid gap-1 text-sm">
                <p className="flex items-center justify-between gap-2">
                  <span className="font-titular">{a.label}</span>
                  {a.isDefault && (
                    <span className="font-etiqueta text-acento-texto">[ Principal ]</span>
                  )}
                </p>
                <p>
                  {a.recipient} · {a.phone}
                </p>
                <p>
                  {a.addressLine}, {a.neighborhood}
                </p>
                <p>{placeLabel(a.departmentCode, a.municipalityCode)}</p>
                {a.notes && <p className="text-texto-suave">{a.notes}</p>}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-2 font-etiqueta">
                <button
                  type="button"
                  onClick={() => setEditing(a)}
                  className="underline underline-offset-4 hover:text-acento-texto"
                >
                  Editar
                </button>
                {!a.isDefault && (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() =>
                      act(
                        () => setDefaultAddressAction(a.id),
                        `${a.label} es tu dirección principal.`,
                      )
                    }
                    className="underline underline-offset-4 hover:text-acento-texto"
                  >
                    Usar como principal
                  </button>
                )}
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    if (confirm(`¿Borrar la dirección "${a.label}"?`))
                      act(() => deleteAddressAction(a.id), "Dirección borrada.");
                  }}
                  className="underline underline-offset-4 hover:text-acento-texto"
                >
                  Borrar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing ? (
        <AddressForm
          key={editing === "nueva" ? "nueva" : editing.id}
          initial={
            editing === "nueva"
              ? { ...EMPTY, recipient: defaultRecipient }
              : { ...editing, notes: editing.notes ?? "" }
          }
          id={editing === "nueva" ? undefined : editing.id}
          canCancel={addresses.length > 0}
          onDone={(msg) => {
            setEditing(null);
            setMessage(msg);
            router.refresh();
          }}
          onCancel={() => setEditing(null)}
        />
      ) : (
        <button
          type="button"
          onClick={() => setEditing("nueva")}
          className="h-12 justify-self-start border-2 border-linea px-6 font-titular text-sm transition-shadow hover:shadow-[4px_4px_0_0_var(--color-azul-cielo)]"
        >
          + Agregar dirección
        </button>
      )}
    </div>
  );
}

function AddressForm({
  initial,
  id,
  canCancel,
  onDone,
  onCancel,
}: {
  initial: In;
  id?: string;
  canCancel: boolean;
  onDone: (message: string) => void;
  onCancel: () => void;
}) {
  const [pending, start] = useTransition();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const f = {
    label: useId(),
    recipient: useId(),
    phone: useId(),
    dep: useId(),
    mun: useId(),
    hood: useId(),
    line: useId(),
    notes: useId(),
    def: useId(),
  };
  const form = useForm<In, unknown, Out>({
    resolver: zodResolver(addressSchema),
    defaultValues: initial,
  });
  const { errors } = form.formState;
  const department = useWatch({ control: form.control, name: "departmentCode" });
  const municipalities = findDepartment(department)?.municipalities ?? [];

  useEffect(() => {
    if (canCancel) titleRef.current?.focus();
  }, [canCancel]);

  // Bogotá tiene un solo municipio: se elige solo (después de pintar sus opciones).
  useEffect(() => {
    const only = findDepartment(department)?.municipalities;
    if (only?.length === 1)
      form.setValue("municipalityCode", only[0]![0], { shouldValidate: true });
  }, [department, form]);

  const onSubmit = form.handleSubmit((values) =>
    start(async () => {
      const res = await saveAddressAction(values, id);
      if (!res.ok) return applyServerErrors(form, res);
      onDone(id ? "Dirección actualizada." : "Dirección guardada.");
    }),
  );

  const err = (k: keyof In) => errors[k]?.message;
  const aria = (fid: string, k: keyof In, hint?: boolean) => ({
    "aria-invalid": err(k) ? true : undefined,
    "aria-describedby": describedBy(fid, err(k), hint),
  });

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="grid max-w-2xl gap-5 bg-tinta-50 p-5 sm:p-8"
      data-testid="form-direccion"
    >
      <h2 ref={titleRef} tabIndex={-1} className="font-titular text-lg outline-none">
        {id ? "Editar dirección" : "Nueva dirección"}
      </h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={f.label} label="Nombre de la dirección" error={err("label")}>
          <Input
            id={f.label}
            placeholder="Casa, Oficina…"
            {...form.register("label")}
            {...aria(f.label, "label")}
          />
        </Field>
        <Field id={f.recipient} label="Quién recibe" error={err("recipient")}>
          <Input
            id={f.recipient}
            autoComplete="name"
            {...form.register("recipient")}
            {...aria(f.recipient, "recipient")}
          />
        </Field>
        <Field id={f.phone} label="Celular de quien recibe" error={err("phone")}>
          <Input
            id={f.phone}
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="300 123 4567"
            {...form.register("phone")}
            {...aria(f.phone, "phone")}
          />
        </Field>
        <Field id={f.dep} label="Departamento" error={err("departmentCode")}>
          <Select
            id={f.dep}
            autoComplete="address-level1"
            {...form.register("departmentCode", {
              onChange: () => form.setValue("municipalityCode", ""),
            })}
            {...aria(f.dep, "departmentCode")}
          >
            <option value="">Elige…</option>
            {DEPARTMENTS.map((d) => (
              <option key={d.code} value={d.code}>
                {d.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field id={f.mun} label="Municipio" error={err("municipalityCode")}>
          <Select
            id={f.mun}
            autoComplete="address-level2"
            disabled={!department}
            {...form.register("municipalityCode")}
            {...aria(f.mun, "municipalityCode")}
          >
            <option value="">{department ? "Elige…" : "Primero el departamento"}</option>
            {municipalities.map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </Select>
        </Field>
        <Field id={f.hood} label="Barrio" error={err("neighborhood")}>
          <Input id={f.hood} {...form.register("neighborhood")} {...aria(f.hood, "neighborhood")} />
        </Field>
        <Field id={f.line} label="Dirección" error={err("addressLine")} className="sm:col-span-2">
          <Input
            id={f.line}
            autoComplete="street-address"
            placeholder="Calle 45 # 12-30, apto 501"
            {...form.register("addressLine")}
            {...aria(f.line, "addressLine")}
          />
        </Field>
        <Field
          id={f.notes}
          label="Indicaciones"
          optional
          hint="Torre, portería, punto de referencia…"
          error={err("notes")}
          className="sm:col-span-2"
        >
          <Input id={f.notes} {...form.register("notes")} {...aria(f.notes, "notes", true)} />
        </Field>
      </div>
      <Checkbox id={f.def} {...form.register("isDefault")}>
        Usar como dirección principal
      </Checkbox>
      {errors.root?.message && (
        <p role="alert" className="text-sm font-semibold text-acento-texto">
          {errors.root.message}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={pending}
          className="h-12 bg-azul-cielo px-8 font-titular text-sm text-negro transition-colors hover:bg-negro hover:text-blanco disabled:opacity-50"
        >
          {pending ? "Guardando…" : "Guardar dirección"}
        </button>
        {canCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="h-12 border-2 border-linea px-6 font-titular text-sm hover:bg-texto hover:text-fondo"
          >
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
