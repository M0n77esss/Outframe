import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountHeading, AccountSkeleton } from "@/components/account/account-heading";
import { AddressBook } from "@/components/account/address-book";
import { listAddresses } from "@/lib/account/server";
import { requireAccount } from "@/lib/auth/guard";

export const metadata: Metadata = { title: "Direcciones" };

export default function DireccionesPage() {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <Direcciones />
    </Suspense>
  );
}

async function Direcciones() {
  const { user, profile } = await requireAccount("/cuenta/direcciones");
  const addresses = await listAddresses(user.id);
  return (
    <>
      <AccountHeading tag="Direcciones" title="¿A dónde te lo enviamos?">
        Enviamos a los 1.122 municipios de Colombia. Guarda hasta 10 direcciones.
      </AccountHeading>
      <AddressBook
        defaultRecipient={profile.fullName}
        addresses={addresses.map((a) => ({
          id: a.id,
          label: a.label,
          recipient: a.recipient,
          phone: a.phone,
          departmentCode: a.departmentCode,
          municipalityCode: a.municipalityCode,
          neighborhood: a.neighborhood,
          addressLine: a.addressLine,
          notes: a.notes,
          isDefault: a.isDefault,
        }))}
      />
    </>
  );
}
