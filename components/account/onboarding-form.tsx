"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useTransition } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { completeOnboardingAction } from "@/app/(tienda)/cuenta/actions";
import { onboardingSchema } from "@/lib/account/schemas";
import { useCart } from "@/lib/cart/store";
import { Checkbox, Field, Input, describedBy } from "./field";
import { applyServerErrors } from "./form-errors";

type In = z.input<typeof onboardingSchema>;
type Out = z.output<typeof onboardingSchema>;

/**
 * Termina el registro. La casilla de datos es OBLIGATORIA y va separada de la de publicidad
 * (opcional, sin marcar por defecto), como pide la Ley 1581 de 2012.
 */
export function OnboardingForm({ defaultName, next }: { defaultName: string; next: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const ids = { name: useId(), phone: useId(), birthday: useId(), data: useId(), ads: useId() };
  const form = useForm<In, unknown, Out>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      fullName: defaultName,
      phone: "",
      birthday: "",
      acceptData: false as never,
      acceptMarketing: false,
    },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) =>
    start(async () => {
      const res = await completeOnboardingAction(values);
      if (!res.ok) return applyServerErrors(form, res);
      const user = useCart.getState().user;
      if (user && res.name) useCart.setState({ user: { ...user, name: res.name } });
      router.replace(next);
      router.refresh();
    }),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="grid max-w-xl gap-5">
      <Field id={ids.name} label="Nombre y apellido" error={errors.fullName?.message}>
        <Input
          id={ids.name}
          autoComplete="name"
          {...form.register("fullName")}
          aria-invalid={errors.fullName ? true : undefined}
          aria-describedby={describedBy(ids.name, errors.fullName?.message)}
        />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          id={ids.phone}
          label="Celular"
          optional
          hint="Para avisarte del envío."
          error={errors.phone?.message}
        >
          <Input
            id={ids.phone}
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="300 123 4567"
            {...form.register("phone")}
            aria-invalid={errors.phone ? true : undefined}
            aria-describedby={describedBy(ids.phone, errors.phone?.message, true)}
          />
        </Field>
        <Field
          id={ids.birthday}
          label="Cumpleaños"
          optional
          hint="Te damos un regalo de puntos ese mes."
          error={errors.birthday?.message}
        >
          <Input
            id={ids.birthday}
            type="date"
            autoComplete="bday"
            {...form.register("birthday")}
            aria-invalid={errors.birthday ? true : undefined}
            aria-describedby={describedBy(ids.birthday, errors.birthday?.message, true)}
          />
        </Field>
      </div>

      <fieldset className="grid gap-4 border-t-2 border-linea pt-5">
        <legend className="sr-only">Autorizaciones</legend>
        <Checkbox id={ids.data} error={errors.acceptData?.message} {...form.register("acceptData")}>
          <strong>Acepto el tratamiento de mis datos personales</strong> según la{" "}
          <Link
            href="/tratamiento-de-datos"
            target="_blank"
            className="underline underline-offset-2"
          >
            política de tratamiento de datos
          </Link>{" "}
          (obligatorio para crear tu cuenta).
        </Checkbox>
        <Checkbox id={ids.ads} {...form.register("acceptMarketing")}>
          Quiero recibir drops, novedades y descuentos por correo y WhatsApp (opcional; puedes
          cambiarlo cuando quieras).
        </Checkbox>
      </fieldset>

      {errors.root?.message && (
        <p role="alert" className="text-sm font-semibold text-acento-texto">
          {errors.root.message}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="h-14 bg-azul-cielo font-titular text-negro transition-colors hover:bg-negro hover:text-blanco disabled:opacity-50"
      >
        {pending ? "Creando tu cuenta…" : "Crear mi cuenta"}
      </button>
    </form>
  );
}
