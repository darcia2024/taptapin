import { BadgeCheck, CreditCard, LayoutDashboard, PackageCheck, ShieldCheck } from "lucide-react";
import { redirect } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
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
    <>
      <AdminPageHeader
        icon={LayoutDashboard}
        eyebrow="Dashboard utama"
        title="Operasional kartu NFC dan QR"
        admin={admin}
      />

      <div className="mx-auto w-full max-w-[1440px] space-y-6 p-4 md:p-8">
        <CardSummaryGrid items={summaryCards} />

        <TrendPanel
          endpoint="/api/admin/dashboard/scan-stats"
          initialTrend={scanStats.trend}
          initialDays={7}
          reportFileName="taptapin-laporan-admin"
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
      </div>
    </>
  );
}
