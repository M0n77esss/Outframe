import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountHeading, AccountSkeleton } from "@/components/account/account-heading";
import { ProfileForm } from "@/components/account/profile-form";
import { CLOTHING_SIZES, SHOE_SIZES } from "@/lib/account/schemas";
import { requireAccount } from "@/lib/auth/guard";

export const metadata: Metadata = { title: "Perfil" };

export default function PerfilPage() {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <Perfil />
    </Suspense>
  );
}

const asSize = <T extends readonly string[]>(list: T, v: string | null) =>
  (list as readonly string[]).includes(v ?? "") ? (v as T[number]) : null;

async function Perfil() {
  const { user, profile } = await requireAccount("/cuenta/perfil");
  return (
    <>
      <AccountHeading tag="Perfil" title="Tus datos">
        Así sabemos a quién entregarle y qué talla mostrarte primero.
      </AccountHeading>
      <ProfileForm
        email={user.email || profile.email}
        defaults={{
          fullName: profile.fullName,
          phone: profile.phone ?? "",
          documentId: profile.documentId ?? "",
          birthday: profile.birthday ?? "",
          usualSizeClothing: asSize(CLOTHING_SIZES, profile.usualSizeClothing),
          usualSizeShoes: asSize(SHOE_SIZES, profile.usualSizeShoes),
        }}
      />
    </>
  );
}
