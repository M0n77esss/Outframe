// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CONSENT_COOKIE,
  COOKIE_POLICY_VERSION,
  parseConsent,
  readConsent,
  saveConsent,
} from "./consent";
import { track, trackPurchaseOnce, type AnalyticsItem } from "./events";

const item: AnalyticsItem = {
  item_id: "nike-dunk",
  item_name: "Nike Dunk",
  item_brand: "Nike",
  price: 649900,
  quantity: 1,
};

type W = Window & {
  gtag?: (...a: unknown[]) => void;
  fbq?: (...a: unknown[]) => void;
  outspaceEvents?: unknown[];
};

afterEach(() => {
  document.cookie = `${CONSENT_COOKIE}=; Max-Age=0; Path=/`;
  const w = window as W;
  delete w.gtag;
  delete w.fbq;
  delete w.outspaceEvents;
  localStorage.clear();
});

describe("consentimiento", () => {
  it("sin cookie no hay permiso", () => {
    expect(readConsent()).toBeNull();
  });

  it("guarda la elección con versión y fecha", () => {
    saveConsent({ analytics: true, marketing: false });
    const c = readConsent();
    expect(c).toMatchObject({ v: COOKIE_POLICY_VERSION, analytics: true, marketing: false });
    expect(Date.parse(c!.at)).not.toBeNaN();
  });

  it("una versión vieja o un valor roto se ignoran (se vuelve a preguntar)", () => {
    expect(
      parseConsent(
        encodeURIComponent(JSON.stringify({ v: "2020-01", analytics: true, marketing: true })),
      ),
    ).toBeNull();
    expect(parseConsent("%7Broto")).toBeNull();
  });
});

describe("eventos", () => {
  it("sin permiso no envía nada", () => {
    const gtag = vi.fn();
    (window as W).gtag = gtag;
    track({ name: "view_item", value: 649900, items: [item] });
    expect(gtag).not.toHaveBeenCalled();
    expect((window as W).outspaceEvents).toBeUndefined();
  });

  it("analítica sí, publicidad no: solo GA4", () => {
    saveConsent({ analytics: true, marketing: false });
    const gtag = vi.fn();
    const fbq = vi.fn();
    Object.assign(window as W, { gtag, fbq });
    track({ name: "add_to_cart", value: 649900, items: [item] });
    expect(gtag).toHaveBeenCalledWith(
      "event",
      "add_to_cart",
      expect.objectContaining({ currency: "COP", value: 649900 }),
    );
    expect(fbq).not.toHaveBeenCalled();
  });

  it("publicidad: Meta recibe el evento estándar en COP", () => {
    saveConsent({ analytics: false, marketing: true });
    const fbq = vi.fn();
    (window as W).fbq = fbq;
    track({ name: "begin_checkout", value: 649900, items: [item] });
    expect(fbq).toHaveBeenCalledWith(
      "track",
      "InitiateCheckout",
      expect.objectContaining({ currency: "COP", content_ids: ["nike-dunk"] }),
    );
  });

  it("la compra se informa una sola vez", () => {
    saveConsent({ analytics: true, marketing: true });
    const gtag = vi.fn();
    (window as W).gtag = gtag;
    const purchase = {
      name: "purchase" as const,
      transaction_id: "OUT-000123",
      value: 659900,
      shipping: 10000,
      items: [item],
    };
    trackPurchaseOnce(purchase);
    trackPurchaseOnce(purchase);
    expect(gtag).toHaveBeenCalledTimes(1);
  });
});
