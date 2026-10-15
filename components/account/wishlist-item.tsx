"use client";

import type { ReactNode } from "react";
import { useWishlist } from "@/lib/wishlist/store";

/** En la página de deseos, esconde al momento el producto que el cliente quita. */
export function WishlistItem({ productId, children }: { productId: string; children: ReactNode }) {
  const gone = useWishlist((s) => s.status === "ready" && !s.ids.includes(productId));
  return gone ? null : <li>{children}</li>;
}
