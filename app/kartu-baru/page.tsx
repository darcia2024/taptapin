import type { Metadata } from "next";
import { ArrowLeft, CreditCard } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { AdminNavBar, AdminNavSpacer } from "@/components/admin/admin-nav";
import { redirect } from "next/navigation";
import { CardGenerator } from "@/components/kartu/card-generator";
import { RecordSaleForm } from "@/components/admin/record-sale-form";
import { getAdminSession } from "@/lib/admin-authorization";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Buat Kartu | Go Review",
  description: "Buat batch kartu Go Review baru beserta Card ID dan Kode Aktivasi Unik.",
};

export default async function NewCardsPage() {
  const admin = await getAdminSession();

  if (!admin) {
    redirect("/masuk?next=" + encodeURIComponent("/kartu-baru"));
  }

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
              <CreditCard className="size-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--md-sys-color-primary)]">
                Go Review
              </p>
              <p className="text-sm text-muted-foreground">Produksi kartu</p>
            </div>
          </div>

          <h1 className="mt-4 text-3xl font-semibold leading-tight text-foreground md:text-4xl">
            Buat kartu baru
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Tag NFC dan QR pada satu kartu memuat link yang sama. Yang membedakan hanya
            penanda sumber, supaya statistik tap dan scan tetap terpisah.
          </p>
        </header>

        <CardGenerator />

        <Suspense fallback={null}>
          <RecordSaleForm />
        </Suspense>

        <AdminNavSpacer />
      </div>

      <AdminNavBar />
    </main>
  );
}
