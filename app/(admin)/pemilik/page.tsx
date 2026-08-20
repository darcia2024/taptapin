import type { Metadata } from "next";
import { Users } from "lucide-react";
import { redirect } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { OwnerAccountManager } from "@/components/admin/owner-account-manager";
import { getAdminSession } from "@/lib/admin-authorization";
import { listOwnerAccounts } from "@/lib/owner-accounts";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pemilik Usaha | TapTapin",
  description: "Daftarkan dan pantau akun pemilik usaha TapTapin.",
};

export default async function OwnerAccountsPage() {
  const admin = await getAdminSession();

  if (!admin) {
    redirect("/masuk?next=" + encodeURIComponent("/pemilik"));
  }

  const owners = await listOwnerAccounts();

  return (
    <>
      <AdminPageHeader
        icon={Users}
        eyebrow="Akun pemilik usaha"
        title="Pemilik usaha"
        description="Setelah punya akun, pemilik bisa mengklaim kartunya sendiri dengan memasukkan Card ID dan Kode Aktivasi yang tertera pada kartu."
        admin={admin}
      />

      <div className="mx-auto w-full max-w-4xl space-y-6 p-4 md:p-8">
        <OwnerAccountManager initialOwners={owners} />
      </div>
    </>
  );
}
