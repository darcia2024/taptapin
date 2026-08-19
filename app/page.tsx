import {
  BadgeCheck,
  Bell,
  CreditCard,
  PackageCheck,
  QrCode,
  Search,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminNavBar, AdminNavRail, AdminNavSpacer } from "@/components/admin/admin-nav";
import { CardTable, type DashboardCard } from "@/components/dashboard/card-table";
import { AdminNotifications } from "@/components/dashboard/admin-notifications";
import { CardSummaryGrid } from "@/components/dashboard/card-summary-grid";
import { CustomerList, type Customer } from "@/components/dashboard/customer-list";
import { LiveScanStats, type LiveEvent } from "@/components/dashboard/live-scan-stats";
import { TrendPanel } from "@/components/dashboard/trend-panel";
import {
  getCardSummary,
  getScanStats,
  listDashboardCards,
  listDashboardCustomers,
  listRecentCardActivity,
} from "@/lib/admin-dashboard";
import { getAdminSession } from "@/lib/admin-authorization";

export const dynamic = "force-dynamic";

const numberFormatter = new Intl.NumberFormat("id-ID");

function formatDate(isoDate: string | null) {
  if (!isoDate) {
    return "-";
  }

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(isoDate));
}

function formatClock(isoDate: string) {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(isoDate));
}

function stockShare(part: number, whole: number) {
  if (whole === 0) {
    return "0% dari stok";
  }

  return Math.round((part / whole) * 100) + "% dari stok";
}

export default async function DashboardPage() {
  const admin = await getAdminSession();

  if (!admin) {
    redirect("/masuk?next=" + encodeURIComponent("/"));
  }

  const [summary, cardList, customerList, scanStats, liveWindow] = await Promise.all([
    getCardSummary(),
    listDashboardCards({ limit: 20 }),
    listDashboardCustomers({ limit: 8 }),
    getScanStats(7),
    getScanStats(1),
  ]);

  const recentActivity = await listRecentCardActivity(8);

  const summaryCards = [
    {
      label: "Kartu dibuat",
      value: numberFormatter.format(summary.totalCards),
      change: "Total kartu terdaftar",
      icon: CreditCard,
      tone: "text-[var(--md-sys-color-on-primary-container)] bg-[var(--md-sys-color-primary-container)]",
    },
    {
      label: "Kartu terjual",
      value: numberFormatter.format(summary.soldCards),
      change: stockShare(summary.soldCards, summary.totalCards),
      icon: PackageCheck,
      tone: "text-[var(--md-sys-color-on-secondary-container)] bg-[var(--md-sys-color-secondary-container)]",
    },
    {
      label: "Belum aktif",
      value: numberFormatter.format(summary.inactiveCards),
      change: "Menunggu aktivasi",
      icon: ShieldCheck,
      tone: "text-[var(--md-sys-color-on-error-container)] bg-[var(--md-sys-color-error-container)]",
    },
    {
      label: "Sudah aktif",
      value: numberFormatter.format(summary.activeCards),
      change: "Terhubung ke bisnis",
      icon: BadgeCheck,
      tone: "text-[var(--md-sys-color-on-primary-container)] bg-[var(--md-sys-color-primary-container)]",
    },
  ];

  const cards: DashboardCard[] = cardList.data.map((card) => ({
    id: card.cardId,
    business: card.businessName,
    owner: card.customer?.name ?? "Belum tercatat",
    status: card.status,
    taps: card.stats.nfcTaps,
    scans: card.stats.qrScans,
    activated: formatDate(card.activatedAt),
  }));

  const customers: Customer[] = customerList.data.map((customer) => ({
    name: customer.name,
    cardId: customer.card.cardId ?? "-",
    businessName: customer.card.businessName,
    contact: customer.email ?? "Email belum tercatat",
    phone: customer.phone ?? "Telepon belum tercatat",
  }));

  const liveEvents: LiveEvent[] = scanStats.latestEvent
    ? [
        {
          id: scanStats.latestEvent.id,
          time: formatClock(scanStats.latestEvent.createdAt),
          label: scanStats.latestEvent.eventType === "nfc" ? "Tap NFC" : "Scan QR",
          business: "Memuat…",
          type: scanStats.latestEvent.eventType,
        },
      ]
    : [];

  return (
    <main className="min-h-screen md3-surface">
      <div className="flex min-h-screen">
        <AdminNavRail />

        <section className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-10 bg-[var(--md-sys-color-surface)]/92 px-4 py-4 backdrop-blur md:px-8">
            <div className="mx-auto flex max-w-[1440px] flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <div className="hidden size-10 items-center justify-center rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] md:flex">
                    <QrCode className="size-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--md-sys-color-primary)]">
                      Go Review
                    </p>
                    <p className="text-sm text-muted-foreground">Dashboard utama</p>
                  </div>
                </div>
                <h1 className="mt-4 text-3xl font-semibold leading-tight text-foreground md:text-4xl">
                  Operasional kartu NFC dan QR
                </h1>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative hidden sm:block">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    className="md3-field w-72 pl-9 pr-3 text-sm outline-none"
                    placeholder="Cari kartu atau bisnis"
                  />
                </div>
                <button className="md3-icon-button bg-[var(--md-sys-color-surface-container)]">
                  <Bell className="size-4" />
                </button>
                <span className="hidden text-sm text-muted-foreground lg:inline">
                  {admin.email} · {admin.role}
                </span>
                <Link href="/akun" className="md3-button-tonal hidden md:inline-flex">
                  Akun saya
                </Link>
                <Link href="/keluar" className="md3-button-tonal hidden md:inline-flex">
                  Keluar
                </Link>
                <Link href="/aktivasi" className="md3-button-filled">
                  <QrCode className="size-4" />
                  Aktivasi kartu
                </Link>
              </div>
            </div>
          </header>

          <div className="mx-auto w-full max-w-[1440px] space-y-6 p-4 md:p-8">
            <CardSummaryGrid items={summaryCards} />

            <TrendPanel
              endpoint="/api/admin/dashboard/scan-stats"
              initialTrend={scanStats.trend}
              initialDays={7}
              reportFileName="go-review-laporan-admin"
            />

            <section className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
              <div id="daftar-kartu" className="min-w-0 scroll-mt-28">
                <CardTable cards={cards} />
              </div>

              <div className="space-y-6">
                <AdminNotifications initialNotifications={recentActivity} />

                <LiveScanStats
                  initialNfc={liveWindow.totals.nfc}
                  initialQr={liveWindow.totals.qr}
                  initialEvents={liveEvents}
                />

                <div id="daftar-pelanggan" className="scroll-mt-28">
                  <CustomerList customers={customers} />
                </div>
              </div>
            </section>

            <AdminNavSpacer />
          </div>
        </section>
      </div>

      <AdminNavBar />
    </main>
  );
}
