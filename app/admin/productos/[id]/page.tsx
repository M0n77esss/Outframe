import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductForm } from "@/components/admin/product-form";
import { AdminTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/guard";
import { getProductForEdit, listBrandsAndCategories } from "@/lib/admin/products";

export const metadata: Metadata = { title: "Editar producto" };

export default function EditarProductoPage({ params }: PageProps<"/admin/productos/[id]">) {
  return (
    <Suspense fallback={<p className="font-etiqueta text-texto-suave">[ Cargando… ]</p>}>
      <Editar params={params} />
    </Suspense>
  );
}

async function Editar({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdmin(`/admin/productos/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [product, { brands, categories }] = await Promise.all([
    getProductForEdit(id),
    listBrandsAndCategories(),
  ]);
  if (!product) notFound();
  return (
    <>
      <p className="mb-2 font-etiqueta">
        <Link href="/admin/productos" className="text-texto-suave hover:text-texto">
          ← Productos
        </Link>
      </p>
      <AdminTitle title={product.name}>Los cambios se ven en la tienda apenas guardas.</AdminTitle>
      <ProductForm key={id} id={id} initial={product} brands={brands} categories={categories} />
    </>
  );
}
