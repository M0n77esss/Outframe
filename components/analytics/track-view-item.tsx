"use client";

import { useEffect } from "react";
import { CONSENT_EVENT } from "@/lib/analytics/consent";
import { track, type AnalyticsItem } from "@/lib/analytics/events";

/**
 * view_item al abrir la ficha. Si la persona acepta las cookies estando en la ficha, se informa
 * en ese momento (antes no había permiso).
 */
export function TrackViewItem({ item }: { item: Omit<AnalyticsItem, "quantity"> }) {
  useEffect(() => {
    const send = () =>
      track({ name: "view_item", value: item.price, items: [{ ...item, quantity: 1 }] });
    send();
    window.addEventListener(CONSENT_EVENT, send, { once: true });
    return () => window.removeEventListener(CONSENT_EVENT, send);
  }, [item]);
  return null;
}
