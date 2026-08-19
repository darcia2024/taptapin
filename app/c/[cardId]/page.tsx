import type { Metadata } from "next";
import { CreditCard, QrCode, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { RedirectInterstitial } from "@/components/redirect/redirect-interstitial";
import { getCardDestination } from "@/lib/card-destination";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Menuju halaman ulasan | Go Review",
  robots: { index: false, follow: false },
};

type PageProps = {
  params: Promise<{ cardId: string }>;
  searchParams: Promise<{ src?: string }>;
};

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center md3-surface px-4 py-10">
      <div className="md3-card-high w-full max-w-md p-6 sm:p-8">{children}</div>
    </main>
  );
}

export default async function CardRedirectPage({ params, searchParams }: PageProps) {
  const { cardId } = await params;
  const { src } = await searchParams;

  const destination = await getCardDestination(cardId);
  const eventType = src === "qr" ? "qr" : "nfc";

  if (!destination) {
    return (
      <Shell>
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)]">
            <TriangleAlert className="size-7" aria-hidden="true" />
          </span>
          <h1 className="text-xl font-semibold text-foreground">Kartu tidak dikenali</h1>
          <p className="text-sm text-muted-foreground">
            Kode kartu <span className="font-semibold">{cardId.toUpperCase()}</span> tidak
            terdaftar di sistem Go Review. Coba tap atau pindai ulang kartunya.
          </p>
        </div>
      </Shell>
    );
  }

  if (destination.status !== "aktif" || !destination.reviewUrl || !destination.businessName) {
    return (
      <Shell>
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-[var(--md-sys-color-surface-container-highest)] text-[var(--md-sys-color-on-surface-variant)]">
            <CreditCard className="size-7" aria-hidden="true" />
          </span>
          <h1 className="text-xl font-semibold text-foreground">Kartu belum aktif</h1>
          <p className="text-sm text-muted-foreground">
            Kartu <span className="font-semibold">{destination.cardId}</span> belum terhubung
            ke bisnis mana pun, jadi belum ada halaman ulasan yang dituju.
          </p>
          <Link href="/aktivasi" className="md3-button-filled">
            <QrCode className="size-4" aria-hidden="true" />
            Aktifkan kartu ini
          </Link>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <RedirectInterstitial
        cardId={destination.cardId}
        businessName={destination.businessName}
        reviewUrl={destination.reviewUrl}
        eventType={eventType}
      />
    </Shell>
  );
}
