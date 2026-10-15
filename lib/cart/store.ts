"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useWishlist } from "@/lib/wishlist/store";
import type { CartInput, CartLineInput, CartNotice, PricedCart } from "./types";

/**
 * Estado del carrito en el navegador.
 * - Se guarda en localStorage SOLO lo que eligió el cliente (variantes, cantidades, cupón, muestra).
 * - Cada cambio se manda a /api/carrito, que devuelve el carrito cotizado por el servidor.
 *   La interfaz muestra EXCLUSIVAMENTE esos totales: el navegador nunca calcula precios.
 * - Con sesión, el servidor además lo guarda en la cuenta.
 */

type SessionUser = { id: string; name: string; email: string; demo: boolean };

type Removed = { line: CartLineInput; index: number; name: string };

type CartState = {
  lines: CartLineInput[];
  couponCode: string | null;
  sampleVariantId: string | null;
  /**
   * De quién es el carrito guardado en este navegador: null = invitado, o el id de la cuenta.
   * Así, al volver de Google o del enlace mágico (página nueva ya con sesión), el carrito del
   * invitado se JUNTA con el de la cuenta en vez de reemplazarse, y nunca se junta dos veces.
   */
  owner: string | null;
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
  /** Tras crear el pedido: el carrito queda vacío (los productos ya están apartados en el pedido). */
  clearAfterOrder: () => void;
  /** Pago rechazado o vencido: vuelve a armar el carrito con los productos del pedido. */
  restore: (cart: CartInput) => void;
  /** Tras iniciar sesión (código, enlace o Google): fusiona el carrito del invitado con el de la cuenta. */
  afterLogin: () => Promise<{ onboarding: boolean }>;
  logout: () => Promise<void>;
};

let requestId = 0;
/** Carga inicial en curso: los cambios del cliente esperan a que termine para no pisar la cuenta. */
let initializing: Promise<void> | null = null;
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

      const unchanged = (s: CartState) =>
        get().lines === s.lines &&
        get().couponCode === s.couponCode &&
        get().sampleVariantId === s.sampleVariantId;

      /** Cotiza en el servidor (y, con sesión, guarda en la cuenta). */
      const quote = async (passive = false) => {
        const id = ++requestId;
        const sent = get();
        set({ pending: true });
        try {
          const priced = await postJson<PricedCart>("/api/carrito", input(sent));
          // Si el cliente cambió algo mientras tanto, esta respuesta ya es vieja: manda la siguiente.
          if (id === requestId && unchanged(sent)) applyPriced(priced, passive);
        } catch {
          if (id === requestId)
            set({ pending: false, error: "No pudimos actualizar tu carrito. Intenta de nuevo." });
        }
      };

      /** Agrupa cambios rápidos (p. ej. varios clics en "+") en una sola cotización. */
      const scheduleSync = (immediate = false) => {
        set({ pending: true });
        clearTimeout(syncTimer);
        syncTimer = setTimeout(() => void get().sync(), immediate ? 0 : 250);
      };

      /** Junta el carrito del invitado con el de la cuenta (el servidor suma sin duplicar). */
      const mergeIntoAccount = async (userId: string) => {
        const priced = await postJson<PricedCart>("/api/carrito/fusionar", input(get()));
        applyPriced(priced);
        set({ owner: userId });
      };

      /**
       * Carga inicial (una vez por visita): sesión, carrito de la cuenta y cotización.
       * Si el cliente toca el carrito mientras carga, su cambio manda.
       */
      const load = async () => {
        const linesAtStart = get().lines;
        try {
          const res = await fetch("/api/sesion", { cache: "no-store" });
          const { user } = (await res.json()) as { user: SessionUser | null };
          set({ user });
          const owner = get().owner ?? null;
          if (user) {
            const account = await fetch("/api/carrito", { cache: "no-store" });
            const { cart } = (await account.json()) as { cart: CartInput | null };
            const accountState = {
              lines: cart?.lines ?? [],
              couponCode: cart?.couponCode ?? null,
              sampleVariantId: cart?.sampleVariantId ?? null,
              owner: user.id,
            };
            if (owner === user.id) {
              // El carrito de la cuenta manda (repetir la fusión en cada carga sumaría dos veces),
              // salvo que el cliente lo haya tocado mientras cargaba.
              if (get().lines === linesAtStart) set(accountState);
              await quote(true);
            } else if (owner === null && get().lines.length > 0) {
              // Carrito de invitado y ya hay sesión (volvió de Google o del enlace): se juntan.
              await mergeIntoAccount(user.id);
            } else {
              set(accountState);
              await quote(true);
            }
          } else {
            // La sesión terminó: el carrito de esa cuenta no se queda a la vista del siguiente invitado.
            if (owner !== null)
              set({ owner: null, lines: [], couponCode: null, sampleVariantId: null });
            await quote(true);
          }
        } catch {
          set({ error: "No pudimos cargar tu carrito. Revisa tu conexión." });
        } finally {
          set({ ready: true });
        }
      };

      return {
        lines: [],
        couponCode: null,
        sampleVariantId: null,
        owner: null,
        priced: null,
        notices: [],
        pending: false,
        error: null,
        user: null,
        ready: false,
        drawerOpen: false,
        removed: null,
        bump: 0,

        init() {
          initializing ??= load();
          return initializing;
        },

        async sync(passive = false) {
          if (initializing && !get().ready) await initializing;
          await quote(passive);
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

        clearAfterOrder() {
          set({ lines: [], couponCode: null, sampleVariantId: null, removed: null, notices: [] });
          scheduleSync(true);
        },

        restore(cart) {
          set({
            lines: cart.lines,
            couponCode: cart.couponCode ?? null,
            sampleVariantId: cart.sampleVariantId ?? null,
            removed: null,
          });
          scheduleSync(true);
        },

        async afterLogin() {
          const res = await fetch("/api/sesion", { cache: "no-store" });
          const { user, onboarding } = (await res.json()) as {
            user: SessionUser | null;
            onboarding: boolean;
          };
          if (!user) throw new Error("No hay sesión.");
          set({ user });
          // Si la carga de la página ya lo juntó (init), no se vuelve a juntar.
          if (get().owner !== user.id) await mergeIntoAccount(user.id);
          return { onboarding };
        },

        async logout() {
          await fetch("/api/sesion", { method: "DELETE" });
          useWishlist.getState().reset();
          // El carrito queda guardado en la cuenta; el navegador vuelve a empezar como invitado.
          set({
            user: null,
            owner: null,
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
        owner: s.owner,
      }),
    },
  ),
);
