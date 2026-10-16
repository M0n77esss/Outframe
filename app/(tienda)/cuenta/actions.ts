"use server";

import { headers } from "next/headers";
import { createElement } from "react";
import { z } from "zod";
import WelcomeEmail from "@/emails/welcome";
import { addressSchema } from "@/lib/account/address-schema";
import { onboardingSchema, profileSchema } from "@/lib/account/schemas";
import {
  claimGuestOrders,
  completeOnboarding,
  createTestOrder,
  deleteAccountData,
  deleteAddress,
  getOrder,
  markWelcomeSent,
  saveAddress,
  setDefaultAddress,
  setMarketingConsent,
  updateProfile,
} from "@/lib/account/server";
import { requireUser } from "@/lib/auth/guard";
import { awardSignupBonus } from "@/lib/loyalty/server";
import { demoAuthEnabled, endSession } from "@/lib/auth/session";
import { sendEmail } from "@/lib/email/send";
import { markDelivered, markShipped } from "@/lib/orders/server";
import { SITE } from "@/lib/site";
import { supabaseAdmin } from "@/lib/supabase/server";

/**
 * Acciones de la cuenta. Cada una: 1) toma el usuario de la sesión del servidor, 2) vuelve a
 * validar con Zod lo que llega del navegador, 3) responde con errores por campo en español.
 */
export type ActionResult =
  | { ok: true; id?: string; name?: string }
  | { ok: false; error?: string; fields?: Record<string, string> };

function fieldErrors(error: z.ZodError): ActionResult {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    fields[key] ??= issue.message;
  }
  return { ok: false, fields, error: "Revisa los campos marcados." };
}

async function safely(fn: () => Promise<ActionResult>): Promise<ActionResult> {
  try {
    return await fn();
  } catch (e) {
    console.error("[cuenta]", e);
    return {
      ok: false,
      error:
        e instanceof Error && e.message.length < 120 && !/\b(sql|select|insert)\b/i.test(e.message)
          ? e.message
          : "Algo falló. Intenta de nuevo.",
    };
  }
}

async function userAgent(): Promise<string | null> {
  return (await headers()).get("user-agent")?.slice(0, 300) ?? null;
}

export async function completeOnboardingAction(input: unknown): Promise<ActionResult> {
  return safely(async () => {
    const user = await requireUser();
    const parsed = onboardingSchema.safeParse(input);
    if (!parsed.success) return fieldErrors(parsed.error);
    const email = user.email || `${user.id}@sin-correo.outspace`;
    const { firstTime } = await completeOnboarding(
      { id: user.id, email },
      parsed.data,
      await userAgent(),
    );
    if (user.email) await claimGuestOrders(user.id, user.email);
    // Outspace Club: tarjeta de socio y 100 puntos de bienvenida (una sola vez).
    await awardSignupBonus(user.id);
    if (firstTime && user.email) {
      const sent = await sendEmail(
        user.email,
        "Bienvenido a OUTSPACE · Tu cuenta ya despegó",
        createElement(WelcomeEmail, { name: parsed.data.fullName, siteUrl: SITE.url }),
      );
      // Sin RESEND_API_KEY no se envía, pero se marca para no repetirlo en cada prueba.
      if (sent || !process.env.RESEND_API_KEY) await markWelcomeSent(user.id);
    }
    return { ok: true, name: parsed.data.fullName };
  });
}

export async function updateProfileAction(input: unknown): Promise<ActionResult> {
  return safely(async () => {
    const user = await requireUser();
    const parsed = profileSchema.safeParse(input);
    if (!parsed.success) return fieldErrors(parsed.error);
    await updateProfile(user.id, parsed.data);
    return { ok: true, name: parsed.data.fullName };
  });
}

export async function saveAddressAction(input: unknown, id?: string): Promise<ActionResult> {
  return safely(async () => {
    const user = await requireUser();
    const parsed = addressSchema.safeParse(input);
    if (!parsed.success) return fieldErrors(parsed.error);
    const safeId = id ? z.uuid().parse(id) : undefined;
    return { ok: true, id: await saveAddress(user.id, parsed.data, safeId) };
  });
}

export async function deleteAddressAction(id: string): Promise<ActionResult> {
  return safely(async () => {
    const user = await requireUser();
    await deleteAddress(user.id, z.uuid().parse(id));
    return { ok: true };
  });
}

export async function setDefaultAddressAction(id: string): Promise<ActionResult> {
  return safely(async () => {
    const user = await requireUser();
    await setDefaultAddress(user.id, z.uuid().parse(id));
    return { ok: true };
  });
}

export async function setMarketingAction(granted: boolean): Promise<ActionResult> {
  return safely(async () => {
    const user = await requireUser();
    await setMarketingConsent(user.id, z.boolean().parse(granted), await userAgent());
    return { ok: true };
  });
}

/** Pedido de PRUEBA (solo con DEMO_AUTH=true) para ver historial y seguimiento antes de la Fase 4. */
export async function createTestOrderAction(stage: number): Promise<ActionResult> {
  return safely(async () => {
    if (!demoAuthEnabled()) {
      return { ok: false, error: "Las herramientas de prueba están desactivadas." };
    }
    const user = await requireUser();
    const number = await createTestOrder(
      { id: user.id, email: user.email || "cliente@outspace.test" },
      z.number().int().min(0).max(4).parse(stage),
    );
    return { ok: true, id: number };
  });
}

/** Borra la cuenta: datos personales, usuario de Supabase Auth y sesión. Pide escribir BORRAR. */
export async function deleteAccountAction(confirmation: string): Promise<ActionResult> {
  return safely(async () => {
    if (confirmation.trim().toUpperCase() !== "BORRAR") {
      return { ok: false, fields: { confirmacion: "Escribe BORRAR para confirmar." } };
    }
    const user = await requireUser();
    await deleteAccountData(user.id);
    if (!user.demo) {
      const admin = supabaseAdmin();
      if (!admin) throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY en el servidor.");
      const { error } = await admin.auth.admin.deleteUser(user.id);
      if (error) throw new Error("No pudimos borrar tu acceso. Escríbenos y lo hacemos por ti.");
    }
    await endSession();
    return { ok: true };
  });
}

/**
 * SOLO PRUEBAS (DEMO_AUTH=true): hace lo que hará el equipo desde el admin (Fase 6) para ver el
 * seguimiento completo y los correos: pagado/preparando → enviado (con guía) → entregado.
 * Nunca marca un pedido como pagado: eso solo lo hace el webhook verificado.
 */
export async function advanceTestOrderAction(number: string): Promise<ActionResult> {
  return safely(async () => {
    if (!demoAuthEnabled())
      return { ok: false, error: "Las herramientas de prueba están desactivadas." };
    const user = await requireUser();
    const found = await getOrder(user.id, z.string().max(40).parse(number));
    if (!found) return { ok: false, error: "Pedido no encontrado." };
    const { order } = found;
    const h = await headers();
    const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
    if (order.status === "pagado" || order.status === "preparando") {
      await markShipped(
        order.id,
        "Servientrega (prueba)",
        String(2_000_000_000 + Math.floor(Math.random() * 99_999_999)),
        origin,
      );
    } else if (order.status === "enviado") {
      await markDelivered(order.id, origin);
    } else {
      return { ok: false, error: "Ese pedido no se puede avanzar." };
    }
    return { ok: true };
  });
}
