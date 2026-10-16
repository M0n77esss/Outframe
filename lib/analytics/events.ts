import { readConsent } from "./consent";

/**
 * Eventos de ecommerce (GA4) y su equivalente en Meta Pixel y TikTok Pixel. Solo informan: los
 * montos vienen de lo que ya calculó el servidor. Sin datos personales (ni correo ni nombre).
 * Si no hay permiso, el evento se descarta.
 */
export type AnalyticsItem = {
  item_id: string;
  item_name: string;
  item_brand: string;
  item_category?: string;
  item_variant?: string;
  price: number;
  quantity: number;
};

export type EcommerceEvent =
  | { name: "view_item"; value: number; items: AnalyticsItem[] }
  | { name: "add_to_cart"; value: number; items: AnalyticsItem[] }
  | { name: "begin_checkout"; value: number; items: AnalyticsItem[]; coupon?: string }
  | {
      name: "purchase";
      transaction_id: string;
      value: number;
      shipping: number;
      items: AnalyticsItem[];
      coupon?: string;
    };

const META: Record<EcommerceEvent["name"], string> = {
  view_item: "ViewContent",
  add_to_cart: "AddToCart",
  begin_checkout: "InitiateCheckout",
  purchase: "Purchase",
};
const TIKTOK: Record<EcommerceEvent["name"], string> = {
  view_item: "ViewContent",
  add_to_cart: "AddToCart",
  begin_checkout: "InitiateCheckout",
  purchase: "CompletePayment",
};

type Win = Window & {
  gtag?: (...args: unknown[]) => void;
  fbq?: (...args: unknown[]) => void;
  ttq?: { track: (event: string, data: Record<string, unknown>) => void };
  /** Registro local de lo enviado (también sirve para las pruebas E2E). */
  outspaceEvents?: EcommerceEvent[];
};

export function track(event: EcommerceEvent) {
  if (typeof window === "undefined") return;
  const consent = readConsent();
  if (!consent || (!consent.analytics && !consent.marketing)) return;
  const w = window as Win;
  (w.outspaceEvents ??= []).push(event);

  const { name, ...params } = event;
  if (consent.analytics) w.gtag?.("event", name, { currency: "COP", ...params });
  if (consent.marketing) {
    const contents = event.items.map((i) => ({
      id: i.item_id,
      quantity: i.quantity,
      item_price: i.price,
    }));
    const common = { currency: "COP", value: event.value, content_type: "product", contents };
    w.fbq?.("track", META[name], {
      ...common,
      content_ids: event.items.map((i) => i.item_id),
      ...(name === "purchase" ? { order_id: event.transaction_id } : {}),
    });
    w.ttq?.track(TIKTOK[name], {
      ...common,
      contents: event.items.map((i) => ({
        content_id: i.item_id,
        content_name: i.item_name,
        quantity: i.quantity,
        price: i.price,
      })),
    });
  }
}

/** Una compra se informa una sola vez por navegador (la página de resultado se puede recargar). */
export function trackPurchaseOnce(event: Extract<EcommerceEvent, { name: "purchase" }>) {
  const key = `outspace-compra-${event.transaction_id}`;
  try {
    if (localStorage.getItem(key)) return;
    if (readConsent()) localStorage.setItem(key, "1");
  } catch {
    // sin almacenamiento: se informa igual
  }
  track(event);
}
