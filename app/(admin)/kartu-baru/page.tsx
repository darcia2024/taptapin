import type { Metadata } from "next";
import { CreditCard } from "lucide-react";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { CardGenerator } from "@/components/kartu/card-generator";
import { RecordSaleForm } from "@/components/admin/record-sale-form";
import { getAdminSession } from "@/lib/admin-authorization";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Buat Kartu | TapTapin",
  description: "Buat batch kartu TapTapin baru beserta Card ID dan Kode Aktivasi Unik.",
};

export default async function NewCardsPage() {
  const admin = await getAdminSession();

  if (!admin) {
    redirect("/masuk?next=" + encodeURIComponent("/kartu-baru"));
  }

  return (
    <>
      <AdminPageHeader
        icon={CreditCard}
        eyebrow="Produksi kartu"
        title="Buat kartu baru"
        description="Tag NFC dan QR pada satu kartu memuat link yang sama. Yang membedakan hanya penanda sumber, supaya statistik tap dan scan tetap terpisah."
        admin={admin}
      />

      <div className="mx-auto w-full max-w-4xl space-y-6 p-4 md:p-8">
        <CardGenerator />

        <Suspense fallback={null}>
          <RecordSaleForm />
        </Suspense>
      </div>
    </>
  );
}
