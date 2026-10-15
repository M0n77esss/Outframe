import "server-only";
import { render } from "@react-email/components";
import type { ReactElement } from "react";
import { Resend } from "resend";

/**
 * Envío de correos con Resend. Sin RESEND_API_KEY (desarrollo) no envía: lo deja en la consola.
 * Remitente: EMAIL_FROM, p. ej. "OUTSPACE <hola@outspace.co>" (dominio verificado en Resend).
 */
export async function sendEmail(
  to: string,
  subject: string,
  email: ReactElement,
): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "OUTSPACE <onboarding@resend.dev>";
  if (!key) {
    console.info(`[correo] (sin RESEND_API_KEY, no se envía) → ${to}: ${subject}`);
    return false;
  }
  try {
    const html = await render(email);
    const text = await render(email, { plainText: true });
    const { error } = await new Resend(key).emails.send({ from, to, subject, html, text });
    if (error) throw new Error(error.message);
    return true;
  } catch (e) {
    // El correo nunca debe tumbar el registro: se registra y se sigue.
    console.error("[correo] no se pudo enviar", e);
    return false;
  }
}
