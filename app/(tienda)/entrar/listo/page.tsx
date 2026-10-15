import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginFinish } from "@/components/account/login-finish";

export const metadata: Metadata = { title: "Entrando", robots: { index: false, follow: false } };

export default function ListoPage() {
  return (
    <main id="contenido" className="pagina grid min-h-[50vh] place-items-center py-20">
      <Suspense>
        <LoginFinish />
      </Suspense>
    </main>
  );
}
