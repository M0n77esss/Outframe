/**
 * Consentimiento de cookies (navegador). Nada de analítica ni publicidad se carga hasta que la
 * persona lo acepta; "Solo necesarias" vale lo mismo que "Aceptar" (mismo tamaño y lugar).
 * Se guarda en una cookie propia con la versión del texto y la fecha (Ley 1581: prueba del permiso).
 */
export const CONSENT_COOKIE = "outspace-cookies";
/** Sube la versión si cambia la política de cookies: se vuelve a preguntar. */
export const COOKIE_POLICY_VERSION = "2026-10";
const MAX_AGE_DAYS = 180;

export type Consent = {
  v: string;
  /** Google Analytics 4 (medición del sitio). */
  analytics: boolean;
  /** Meta Pixel y TikTok Pixel (publicidad). */
  marketing: boolean;
  at: string;
};

export const CONSENT_EVENT = "outspace:consentimiento";
export const OPEN_PREFERENCES_EVENT = "outspace:abrir-cookies";

export function parseConsent(raw: string | undefined | null): Consent | null {
  if (!raw) return null;
  try {
    const c = JSON.parse(decodeURIComponent(raw)) as Partial<Consent>;
    if (
      c.v !== COOKIE_POLICY_VERSION ||
      typeof c.analytics !== "boolean" ||
      typeof c.marketing !== "boolean"
    )
      return null;
    return { v: c.v, analytics: c.analytics, marketing: c.marketing, at: String(c.at ?? "") };
  } catch {
    return null;
  }
}

export function readConsent(): Consent | null {
  if (typeof document === "undefined") return null;
  const raw = document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${CONSENT_COOKIE}=`))
    ?.slice(CONSENT_COOKIE.length + 1);
  return parseConsent(raw);
}

export function saveConsent(choice: { analytics: boolean; marketing: boolean }): Consent {
  const consent: Consent = { v: COOKIE_POLICY_VERSION, ...choice, at: new Date().toISOString() };
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${encodeURIComponent(JSON.stringify(consent))}; Path=/; Max-Age=${MAX_AGE_DAYS * 86_400}; SameSite=Lax${secure}`;
  window.dispatchEvent(new CustomEvent<Consent>(CONSENT_EVENT, { detail: consent }));
  return consent;
}

export function openCookiePreferences() {
  window.dispatchEvent(new Event(OPEN_PREFERENCES_EVENT));
}
