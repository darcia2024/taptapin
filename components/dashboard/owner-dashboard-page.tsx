import { BadgeCheck, ExternalLink, LogOut, MapPin, Plus, UserRound } from "lucide-react";
import Link from "next/link";
import { OwnerCardList, type OwnerCard } from "@/components/dashboard/owner-card-list";
import { OwnerRealtimeStats } from "@/components/dashboard/owner-realtime-stats";
import { TrendPanel } from "@/components/dashboard/trend-panel";
import { CardClaimForm } from "@/components/kartu/card-claim-form";
import type { OwnerDashboardData } from "@/lib/owner-dashboard";

type OwnerDashboardPageProps = {
  owner: { name: string; email: string };
  dashboard: OwnerDashboardData;
};

/** Nama file CSV tidak boleh memuat karakter aneh dari nama bisnis/pemilik. */
function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "pemilik"
  );
}

function formatLastSeen(isoDate: string | null) {
  if (!isoDate) {
    return "belum ada";
  }

  const elapsedMinutes = Math.round((Date.now() - new Date(isoDate).getTime()) / 60000);

  if (elapsedMinutes < 1) {
    return "baru saja";
  }

  if (elapsedMinutes < 60) {
    return elapsedMinutes + " menit lalu";
  }

  const elapsedHours = Math.round(elapsedMinutes / 60);

  if (elapsedHours < 24) {
    return elapsedHours + " jam lalu";
  }

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
  }).format(new Date(isoDate));
}

export function OwnerDashboardPage({ owner, dashboard }: OwnerDashboardPageProps) {
  const { summary, cards, trend, primaryBusinessName } = dashboard;

  const ownerCards: OwnerCard[] = cards.map((card) => ({
    id: card.cardId,
    location: card.businessName ?? "Belum terhubung",
    status: card.status,
    taps: card.nfcTaps,
    scans: card.qrScans,
    lastSeen: formatLastSeen(card.lastEventAt),
  }));

  const primaryReviewUrl = cards.find((card) => card.reviewUrl)?.reviewUrl ?? null;
  const reportFileName =
    "go-review-laporan-" + slugify(primaryBusinessName ?? owner.name);

  return (
    <main className="min-h-screen md3-surface px-4 py-5 md:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="md3-card-high flex flex-col gap-4 p-6 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--md-sys-color-primary)]">
              Dashboard Pemilik Usaha
            </p>
            <h1 className="mt-2 text-4xl font-semibold leading-tight text-foreground">
              {primaryBusinessName ?? owner.name}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-4" />
                {owner.email}
              </span>
              <span className="inline-flex items-center gap-1">
                <BadgeCheck className="size-4 text-[var(--md-sys-color-primary)]" />
                {summary.activeCards} dari {summary.cardCount} kartu aktif
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href="/akun" className="md3-button-tonal">
              <UserRound className="size-4" />
              Akun saya
            </Link>
            <Link href="/keluar" className="md3-button-tonal">
              <LogOut className="size-4" />
              Keluar
            </Link>
            {primaryReviewUrl ? (
              <a
                href={primaryReviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="md3-button-filled"
              >
                <ExternalLink className="size-4" />
                Halaman review
              </a>
            ) : null}
          </div>
        </header>

        <OwnerRealtimeStats
          activeCards={summary.activeCards}
          initialNfc={summary.nfcTaps}
          initialQr={summary.qrScans}
        />

        <section className="md3-card p-5 md:p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <Plus className="size-4 text-[var(--md-sys-color-primary)]" aria-hidden="true" />
            Tambahkan kartu ke akun
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Punya kartu Go Review lain? Masukkan Card ID dan Kode Aktivasi yang tertera pada
            kartu untuk memantau tap dan scan-nya di sini.
          </p>
          <div className="mt-5">
            <CardClaimForm />
          </div>
        </section>

        <section className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <TrendPanel
            endpoint="/api/owner/dashboard/trend"
            initialTrend={trend}
            initialDays={7}
            reportFileName={reportFileName}
          />

          <OwnerCardList cards={ownerCards} />
        </section>
      </div>
    </main>
  );
}
