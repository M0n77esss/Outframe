import type { Metadata } from "next";
import { CollectionPage } from "@/components/catalog/collection-page";
import { COLLECTIONS } from "@/lib/catalog/collections";

const collection = COLLECTIONS.sneakers;

export const metadata: Metadata = {
  title: collection.title,
  description: collection.description,
  alternates: { canonical: collection.path },
};

export default function Page({ searchParams }: PageProps<"/sneakers">) {
  return <CollectionPage collection="sneakers" searchParams={searchParams} />;
}
