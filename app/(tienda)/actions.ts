"use server";

import { z } from "zod";
import { getDb } from "@/db";
import { newsletterSubscribers } from "@/db/schema";

/** Versión del texto de consentimiento (Ley 1581 de 2012). Cámbiala si cambias el texto. */
const NEWSLETTER_CONSENT_VERSION = "2026-10-v1";

export type NewsletterState = { status: "idle" | "ok" | "error"; message: string };

const schema = z.object({
  email: z.email("Revisa tu correo: parece que le falta algo."),
  consent: z.literal("on", { error: "Necesitamos tu autorización para escribirte." }),
});

export async function subscribeNewsletter(
  _prev: NewsletterState,
  formData: FormData,
): Promise<NewsletterState> {
  const parsed = schema.safeParse({
    email: String(formData.get("email") ?? "")
      .trim()
      .toLowerCase(),
    consent: formData.get("consent") ?? undefined,
  });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Revisa los datos." };
  }
  try {
    const db = await getDb();
    await db
      .insert(newsletterSubscribers)
      .values({ email: parsed.data.email, consentVersion: NEWSLETTER_CONSENT_VERSION })
      .onConflictDoNothing({ target: newsletterSubscribers.email });
    return { status: "ok", message: "¡Listo! Te avisamos primero de cada drop." };
  } catch {
    return { status: "error", message: "No pudimos guardarte. Intenta de nuevo en un momento." };
  }
}
