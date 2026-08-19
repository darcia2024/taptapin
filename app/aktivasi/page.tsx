import type { Metadata } from "next";
import { ArrowLeft, QrCode } from "lucide-react";
import Link from "next/link";
import { ActivationFlow } from "@/components/aktivasi/activation-flow";
import { getOwnerSession } from "@/lib/owner-authorization";

export const metadata: Metadata = {
  title: "Aktivasi Kartu | Go Review",
  description:
    "Hubungkan kartu Go Review yang masih netral ke bisnis Google Maps dalam empat langkah.",
};

export const dynamic = "force-dynamic";

export default async function ActivationPage() {
  const session = await getOwnerSession();

  return (
    <main className="min-h-screen md3-surface px-4 py-5 md:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="md3-card-high flex flex-col gap-4 p-6 md:flex-row md:items-start md:justify-between">
          <div>
            <Link href="/" className="md3-button-tonal">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Kembali ke dashboard
            </Link>
            <div className="mt-4 flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
                <QrCode className="size-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--md-sys-color-primary)]">
                  Go Review
                </p>
                <p className="text-sm text-muted-foreground">Aktivasi kartu</p>
              </div>
            </div>
            <h1 className="mt-4 text-3xl font-semibold leading-tight text-foreground md:text-4xl">
              Hubungkan kartu ke bisnis Anda
            </h1>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              Ikuti empat langkah berikut untuk mengubah kartu netral menjadi kartu aktif yang
              langsung mengarah ke halaman Google Review bisnis Anda.
            </p>
          </div>
        </header>

        <ActivationFlow
          viewer={
            session ? { name: session.user.name, email: session.user.email } : null
          }
        />
      </div>
    </main>
  );
}
