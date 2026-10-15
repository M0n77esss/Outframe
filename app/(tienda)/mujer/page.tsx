import type { Metadata } from "next";
import { CollectionPage } from "@/components/catalog/collection-page";
import { COLLECTIONS } from "@/lib/catalog/collections";

const collection = COLLECTIONS.mujer;

export const metadata: Metadata = {
  title: collection.title,
  description: collection.description,
  alternates: { canonical: collection.path },
};

export default function Page({ searchParams }: PageProps<"/mujer">) {
  return <CollectionPage collection="mujer" searchParams={searchParams} />;
}
