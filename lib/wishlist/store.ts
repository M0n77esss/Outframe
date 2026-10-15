"use client";

import { create } from "zustand";

/**
 * Lista de deseos en el navegador: ids de productos de la cuenta. Se carga cuando hay sesión y
 * cada cambio se guarda en el servidor (optimista: si falla, se revierte).
 */
type WishlistState = {
  ids: string[];
  status: "idle" | "loading" | "ready";
  load: () => Promise<void>;
  toggle: (productId: string) => Promise<void>;
  reset: () => void;
};

let loading: Promise<void> | null = null;

export const useWishlist = create<WishlistState>()((set, get) => ({
  ids: [],
  status: "idle",
  load() {
    if (get().status === "ready") return Promise.resolve();
    loading ??= (async () => {
      set({ status: "loading" });
      try {
        const res = await fetch("/api/deseos", { cache: "no-store" });
        const { ids } = (await res.json()) as { ids: string[] };
        set({ ids, status: "ready" });
      } catch {
        set({ status: "idle" });
      } finally {
        loading = null;
      }
    })();
    return loading;
  },
  async toggle(productId) {
    // Primero la lista real; si no, una carga lenta podría pisar el cambio.
    await get().load();
    const on = !get().ids.includes(productId);
    const before = get().ids;
    set({ ids: on ? [productId, ...before] : before.filter((id) => id !== productId) });
    try {
      const res = await fetch("/api/deseos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, on }),
      });
      if (!res.ok) throw new Error();
    } catch {
      set({ ids: before });
    }
  },
  reset: () => {
    loading = null;
    set({ ids: [], status: "idle" });
  },
}));
