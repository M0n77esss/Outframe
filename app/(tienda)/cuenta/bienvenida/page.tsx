import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AccountSkeleton } from "@/components/account/account-heading";
import { OnboardingForm } from "@/components/account/onboarding-form";
import { StackedHeadline } from "@/components/motion/stacked-headline";
import { Tag } from "@/components/ui/tag";
import { getProfile, needsOnboarding } from "@/lib/account/server";
import { safeNextPath } from "@/lib/auth/next-path";
import { getSessionUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Crea tu cuenta" };

/** Último paso del registro: nombre y aceptación del tratamiento de datos (Ley 1581). */
export default function BienvenidaPage({ searchParams }: PageProps<"/cuenta/bienvenida">) {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <Bienvenida searchParams={searchParams} />
    </Suspense>
  );
}

async function Bienvenida({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = (await searchParams).siguiente;
  const next = safeNextPath(typeof raw === "string" ? raw : null);
  await connection();
  const user = await getSessionUser();
  if (!user) redirect(`/entrar?siguiente=${encodeURIComponent("/cuenta/bienvenida")}`);
  if (!(await needsOnboarding(user.id))) redirect(next);
  const profile = await getProfile(user.id);
  const suggested =
    profile?.fullName ?? (user.name.includes("@") || !user.name.includes(" ") ? "" : user.name);

  return (
    <div className="grid gap-8">
      <header className="grid gap-4">
        <Tag tone="azul">Último paso</Tag>
        <StackedHeadline
          lines={[
            "Ya casi",
            <span key="b" className="text-acento-texto">
              despegas.
            </span>,
          ]}
          className="font-titular text-[clamp(2.5rem,9vw,5.5rem)] leading-[0.86] tracking-[-0.03em]"
        />
        <p className="max-w-lg text-sm text-texto-suave">
          Entraste con <strong className="text-texto">{user.email}</strong>. Dinos cómo te llamas y
          acepta el tratamiento de datos para crear tu cuenta.
        </p>
      </header>
      <OnboardingForm defaultName={suggested} next={next} />
    </div>
  );
}
