import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductForm } from "@/components/admin/product-form";
import { AdminTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/guard";
import { listBrandsAndCategories } from "@/lib/admin/products";

export const metadata: Metadata = { title: "Nuevo producto" };

export default function NuevoProductoPage() {
  return (
    <Suspense fallback={<p className="font-etiqueta text-texto-suave">[ Cargando… ]</p>}>
      <Nuevo />
    </Suspense>
  );
}

async function Nuevo() {
  await requireAdmin("/admin/productos/nuevo");
  const { brands, categories } = await listBrandsAndCategories();
  return (
    <>
      <AdminTitle title="Nuevo producto">
        Empieza como borrador; publícalo cuando tenga fotos y tallas.
      </AdminTitle>
      <ProductForm
        brands={brands}
        categories={categories}
        initial={{
          name: "",
          slug: "",
          brandId: "",
          categoryId: "",
          gender: "unisex",
          description: "",
          priceCop: 0,
          compareAtCop: null,
          tags: [],
          status: "borrador",
          featured: false,
          dropAt: null,
          perfume: null,
          variants: [],
          images: [],
        }}
      />
    </>
  );
}
