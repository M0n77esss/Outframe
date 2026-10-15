"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { updateProfileAction } from "@/app/(tienda)/cuenta/actions";
import { CLOTHING_SIZES, profileSchema, SHOE_SIZES } from "@/lib/account/schemas";
import { useCart } from "@/lib/cart/store";
import { Field, Input, Select, describedBy } from "./field";
import { applyServerErrors } from "./form-errors";

type In = z.input<typeof profileSchema>;
type Out = z.output<typeof profileSchema>;

export function ProfileForm({ email, defaults }: { email: string; defaults: In }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);
  const ids = {
    email: useId(),
    name: useId(),
    phone: useId(),
    doc: useId(),
    birthday: useId(),
    clothing: useId(),
    shoes: useId(),
  };
  const form = useForm<In, unknown, Out>({
    resolver: zodResolver(profileSchema),
    defaultValues: defaults,
  });
  const { errors, isDirty } = form.formState;

  const onSubmit = form.handleSubmit((values) =>
    start(async () => {
      setSaved(false);
      const res = await updateProfileAction(values);
      if (!res.ok) return applyServerErrors(form, res);
      form.reset(form.getValues());
      setSaved(true);
      const user = useCart.getState().user;
      if (user && res.name) useCart.setState({ user: { ...user, name: res.name } });
      router.refresh();
    }),
  );

  const err = (k: keyof In) => errors[k]?.message;
  const aria = (id: string, k: keyof In, hint?: boolean) => ({
    "aria-invalid": err(k) ? true : undefined,
    "aria-describedby": describedBy(id, err(k), hint),
  });

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="grid max-w-2xl gap-5"
      onChange={() => setSaved(false)}
    >
      <Field
        id={ids.email}
        label="Correo"
        hint="Es tu forma de entrar. Para cambiarlo, escríbenos."
      >
        <Input
          id={ids.email}
          value={email}
          readOnly
          disabled
          aria-describedby={`${ids.email}-ayuda`}
        />
      </Field>
      <Field id={ids.name} label="Nombre y apellido" error={err("fullName")}>
        <Input
          id={ids.name}
          autoComplete="name"
          {...form.register("fullName")}
          {...aria(ids.name, "fullName")}
        />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={ids.phone} label="Celular" optional error={err("phone")}>
          <Input
            id={ids.phone}
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="300 123 4567"
            {...form.register("phone")}
            {...aria(ids.phone, "phone")}
          />
        </Field>
        <Field
          id={ids.doc}
          label="Cédula"
          optional
          hint="Solo para tu factura electrónica."
          error={err("documentId")}
        >
          <Input
            id={ids.doc}
            inputMode="numeric"
            placeholder="1020304050"
            {...form.register("documentId")}
            {...aria(ids.doc, "documentId", true)}
          />
        </Field>
        <Field
          id={ids.birthday}
          label="Cumpleaños"
          optional
          hint="Para tu regalo de puntos."
          error={err("birthday")}
        >
          <Input
            id={ids.birthday}
            type="date"
            autoComplete="bday"
            {...form.register("birthday")}
            {...aria(ids.birthday, "birthday", true)}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field id={ids.clothing} label="Talla de ropa" optional error={err("usualSizeClothing")}>
            <Select id={ids.clothing} {...form.register("usualSizeClothing")}>
              <option value="">—</option>
              {CLOTHING_SIZES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
          </Field>
          <Field id={ids.shoes} label="Talla de tenis" optional error={err("usualSizeShoes")}>
            <Select id={ids.shoes} {...form.register("usualSizeShoes")}>
              <option value="">—</option>
              {SHOE_SIZES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
          </Field>
        </div>
      </div>
      {errors.root?.message && (
        <p role="alert" className="text-sm font-semibold text-acento-texto">
          {errors.root.message}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending || !isDirty}
          className="h-12 bg-azul-cielo px-8 font-titular text-sm text-negro transition-colors hover:bg-negro hover:text-blanco disabled:opacity-40"
        >
          {pending ? "Guardando…" : "Guardar cambios"}
        </button>
        <p role="status" className="font-etiqueta text-acento-texto">
          {saved ? "[ Guardado ]" : ""}
        </p>
      </div>
    </form>
  );
}
