import type { Metadata } from "next";
import { InfoPageView } from "@/components/content/info-page";
import { INFO_PAGES } from "@/lib/content/pages";

const page = INFO_PAGES["tratamiento-de-datos"];

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: `/${page.slug}` },
};

export default function Page() {
  return <InfoPageView page={page} />;
}
