import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AccountHeading, AccountSkeleton } from "@/components/account/account-heading";
import { WishlistItem } from "@/components/account/wishlist-item";
import { ProductTile } from "@/components/product/product-tile";
import { listWishlistIds } from "@/lib/account/server";
import { requireAccount } from "@/lib/auth/guard";
import { getCatalog } from "@/lib/catalog/queries";

export const metadata: Metadata = { title: "Lista de deseos" };

export default function DeseosPage() {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <Deseos />
    </Suspense>
  );
}

async function Deseos() {
  const { user } = await requireAccount("/cuenta/deseos");
  const [ids, catalog] = await Promise.all([listWishlistIds(user.id), getCatalog()]);
  const byId = new Map(catalog.map((p) => [p.id, p]));
  const products = ids.map((id) => byId.get(id)).filter((p) => p !== undefined);

  return (
    <>
      <AccountHeading tag="Lista de deseos" title="Lo que te tiene pensando">
        Toca el corazón en cualquier producto para guardarlo aquí.
      </AccountHeading>
      {products.length === 0 ? (
        <div className="grid justify-items-start gap-4 border-2 border-dashed border-linea p-8">
          <p className="font-titular text-xl">Tu lista está vacía.</p>
          <Link
            href="/tienda?orden=novedad"
            className="bg-azul-cielo px-6 py-3 font-titular text-sm text-negro hover:bg-negro hover:text-blanco"
          >
            Explorar la tienda →
          </Link>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3" data-testid="lista-deseos">
          {products.map((p) => (
            <WishlistItem key={p.id} productId={p.id}>
              <ProductTile product={p} sizes="(min-width: 768px) 25vw, 50vw" />
            </WishlistItem>
          ))}
        </ul>
      )}
    </>
  );
}
