import type { Metadata } from "next";
import { ArrowLeft, Users } from "lucide-react";
import Link from "next/link";
import { AdminNavBar, AdminNavSpacer } from "@/components/admin/admin-nav";
import { redirect } from "next/navigation";
import { OwnerAccountManager } from "@/components/admin/owner-account-manager";
import { getAdminSession } from "@/lib/admin-authorization";
import { listOwnerAccounts } from "@/lib/owner-accounts";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pemilik Usaha | Go Review",
  description: "Daftarkan dan pantau akun pemilik usaha Go Review.",
};

export default async function OwnerAccountsPage() {
  const admin = await getAdminSession();

  if (!admin) {
    redirect("/masuk?next=" + encodeURIComponent("/pemilik"));
  }

  const owners = await listOwnerAccounts();

  return (
    <main className="min-h-screen md3-surface px-4 py-5 md:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="md3-card-high p-6">
          <Link href="/" className="md3-button-tonal">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke dashboard
          </Link>

          <div className="mt-4 flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
              <Users className="size-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--md-sys-color-primary)]">
                Go Review
              </p>
              <p className="text-sm text-muted-foreground">Akun pemilik usaha</p>
            </div>
          </div>

          <h1 className="mt-4 text-3xl font-semibold leading-tight text-foreground md:text-4xl">
            Pemilik usaha
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Setelah punya akun, pemilik bisa mengklaim kartunya sendiri dengan memasukkan
            Card ID dan Kode Aktivasi yang tertera pada kartu.
          </p>
        </header>

        <OwnerAccountManager initialOwners={owners} />

        <AdminNavSpacer />
      </div>

      <AdminNavBar />
    </main>
  );
}
