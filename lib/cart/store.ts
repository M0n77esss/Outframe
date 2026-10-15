"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { CartInput, CartLineInput, CartNotice, PricedCart } from "./types";

/**
 * Estado del carrito en el navegador.
 * - Se guarda en localStorage SOLO lo que eligió el cliente (variantes, cantidades, cupón, muestra).
 * - Cada cambio se manda a /api/carrito, que devuelve el carrito cotizado por el servidor.
 *   La interfaz muestra EXCLUSIVAMENTE esos totales: el navegador nunca calcula precios.
 * - Con sesión, el servidor además lo guarda en la cuenta.
 */

type SessionUser = { id: string; name: string; demo: boolean };

type Removed = { line: CartLineInput; index: number; name: string };

type CartState = {
  lines: CartLineInput[];
  couponCode: string | null;
  sampleVariantId: string | null;
  /** Último carrito cotizado por el servidor. */
  priced: PricedCart | null;
  /**
   * Avisos del servidor ("cambió de precio", "se agotó"…). Se acumulan en las revisiones pasivas
   * (al cargar, al abrir el checkout) y se reemplazan cuando el cliente cambia el carrito.
   */
  notices: CartNotice[];
  pending: boolean;
  error: string | null;
  user: SessionUser | null;
  ready: boolean;
  drawerOpen: boolean;
  removed: Removed | null;
  /** Se incrementa en cada producto añadido (para el rebote del contador). */
  bump: number;

  init: () => Promise<void>;
  /** passive = revisión sin cambios del cliente: conserva los avisos anteriores. */
  sync: (passive?: boolean) => Promise<void>;
  add: (variantId: string, quantity: number, seenPriceCop?: number) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  changeVariant: (fromId: string, toId: string) => void;
  remove: (variantId: string) => void;
  undoRemove: () => void;
  saveForLater: (variantId: string, saved: boolean) => void;
  applyCoupon: (code: string | null) => void;
  selectSample: (variantId: string | null) => void;
  setDrawer: (open: boolean) => void;
  login: () => Promise<void>;
  logout: () => Promise<void>;
};

let requestId = 0;
let syncTimer: ReturnType<typeof setTimeout> | undefined;

const input = (s: Pick<CartState, "lines" | "couponCode" | "sampleVariantId">): CartInput => ({
  lines: s.lines,
  couponCode: s.couponCode,
  sampleVariantId: s.sampleVariantId,
});

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => {
      /** Aplica la respuesta del servidor: totales + líneas normalizadas (cantidades ajustadas). */
      const applyPriced = (priced: PricedCart, passive = false) =>
        set({
          priced,
          notices: passive
            ? [...get().notices, ...priced.notices].filter(
                (n, i, all) => all.findIndex((m) => m.message === n.message) === i,
              )
            : priced.notices,
          lines: priced.normalized.lines,
          couponCode: priced.normalized.couponCode ?? null,
          sampleVariantId: priced.normalized.sampleVariantId ?? null,
          pending: false,
          error: null,
        });

      /** Agrupa cambios rápidos (p. ej. varios clics en "+") en una sola cotización. */
      const scheduleSync = (immediate = false) => {
        set({ pending: true });
        clearTimeout(syncTimer);
        syncTimer = setTimeout(() => void get().sync(), immediate ? 0 : 250);
      };

      return {
        lines: [],
        couponCode: null,
        sampleVariantId: null,
        priced: null,
        notices: [],
        pending: false,
        error: null,
        user: null,
        ready: false,
        drawerOpen: false,
        removed: null,
        bump: 0,

        async init() {
          // Si el cliente toca el carrito mientras carga (p. ej. añade algo), su cambio manda.
          const linesAtStart = get().lines;
          try {
            const res = await fetch("/api/sesion", { cache: "no-store" });
            const { user } = (await res.json()) as { user: SessionUser | null };
            set({ user });
            if (user) {
              // Con sesión, el carrito de la cuenta manda (la fusión solo ocurre al iniciar sesión;
              // repetirla en cada carga sumaría cantidades dos veces).
              const account = await fetch("/api/carrito", { cache: "no-store" });
              const { cart } = (await account.json()) as { cart: CartInput | null };
              if (cart && get().lines === linesAtStart) {
                set({
                  lines: cart.lines,
                  couponCode: cart.couponCode ?? null,
                  sampleVariantId: cart.sampleVariantId ?? null,
                });
              }
            }
            await get().sync(true);
          } catch {
            set({ error: "No pudimos cargar tu carrito. Revisa tu conexión." });
          } finally {
            set({ ready: true });
          }
        },

        async sync(passive = false) {
          const id = ++requestId;
          set({ pending: true });
          try {
            const priced = await postJson<PricedCart>("/api/carrito", input(get()));
            if (id === requestId) applyPriced(priced, passive);
          } catch {
            if (id === requestId)
              set({ pending: false, error: "No pudimos actualizar tu carrito. Intenta de nuevo." });
          }
        },

        add(variantId, quantity, seenPriceCop) {
          const current = get().lines;
          const lines = current.some((l) => l.variantId === variantId)
            ? current.map((l) =>
                l.variantId === variantId
                  ? { ...l, quantity: l.quantity + quantity, savedForLater: false }
                  : l,
              )
            : [...current, { variantId, quantity, seenPriceCop }];
          set({ lines, drawerOpen: true, removed: null, bump: get().bump + 1 });
          scheduleSync(true);
        },

        setQuantity(variantId, quantity) {
          set({
            lines: get().lines.map((l) =>
              l.variantId === variantId ? { ...l, quantity: Math.max(1, quantity) } : l,
            ),
          });
          scheduleSync();
        },

        changeVariant(fromId, toId) {
          const lines = get().lines;
          const from = lines.find((l) => l.variantId === fromId);
          if (!from || fromId === toId) return;
          const target = lines.find((l) => l.variantId === toId);
          set({
            lines: target
              ? lines
                  .filter((l) => l.variantId !== fromId)
                  .map((l) =>
                    l.variantId === toId ? { ...l, quantity: l.quantity + from.quantity } : l,
                  )
              : lines.map((l) =>
                  l.variantId === fromId ? { variantId: toId, quantity: from.quantity } : l,
                ),
          });
          scheduleSync(true);
        },

        remove(variantId) {
          const lines = get().lines;
          const index = lines.findIndex((l) => l.variantId === variantId);
          if (index === -1) return;
          const name =
            [...(get().priced?.lines ?? []), ...(get().priced?.saved ?? [])].find(
              (l) => l.variantId === variantId,
            )?.name ?? "El producto";
          set({
            lines: lines.filter((l) => l.variantId !== variantId),
            removed: { line: lines[index]!, index, name },
          });
          scheduleSync(true);
        },

        undoRemove() {
          const removed = get().removed;
          if (!removed) return;
          const lines = [...get().lines];
          lines.splice(Math.min(removed.index, lines.length), 0, removed.line);
          set({ lines, removed: null });
          scheduleSync(true);
        },

        saveForLater(variantId, saved) {
          set({
            lines: get().lines.map((l) =>
              l.variantId === variantId ? { ...l, savedForLater: saved } : l,
            ),
          });
          scheduleSync(true);
        },

        applyCoupon(code) {
          set({ couponCode: code?.trim() ? code.trim().toUpperCase() : null });
          scheduleSync(true);
        },

        selectSample(variantId) {
          set({ sampleVariantId: variantId });
          scheduleSync(true);
        },

        setDrawer(open) {
          set({ drawerOpen: open });
        },

        async login() {
          const res = await fetch("/api/sesion", { method: "POST" });
          if (!res.ok) throw new Error("No se pudo iniciar sesión.");
          const { user } = (await res.json()) as { user: SessionUser };
          set({ user });
          const priced = await postJson<PricedCart>("/api/carrito/fusionar", input(get()));
          applyPriced(priced);
        },

        async logout() {
          await fetch("/api/sesion", { method: "DELETE" });
          // El carrito queda guardado en la cuenta; el navegador vuelve a empezar como invitado.
          set({
            user: null,
            lines: [],
            couponCode: null,
            sampleVariantId: null,
            priced: null,
            notices: [],
            removed: null,
          });
          await get().sync();
        },
      };
    },
    {
      name: "outspace-carrito",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        lines: s.lines,
        couponCode: s.couponCode,
        sampleVariantId: s.sampleVariantId,
      }),
    },
  ),
);
