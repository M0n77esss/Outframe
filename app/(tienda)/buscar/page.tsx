import type { Metadata } from "next";
import { CollectionPage } from "@/components/catalog/collection-page";
import { COLLECTIONS } from "@/lib/catalog/collections";

const collection = COLLECTIONS.buscar;

export const metadata: Metadata = {
  title: collection.title,
  description: collection.description,
  alternates: { canonical: collection.path },
  robots: { index: false, follow: true },
};

export default function Page({ searchParams }: PageProps<"/buscar">) {
  return <CollectionPage collection="buscar" searchParams={searchParams} />;
}
