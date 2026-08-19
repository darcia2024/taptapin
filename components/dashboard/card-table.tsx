"use client";

import { Plus, Search, Settings2, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";

export type DashboardCard = {
  id: string;
  business: string;
  owner: string;
  status: "aktif" | "terjual" | "netral" | "nonaktif";
  taps: number;
  scans: number;
  activated: string;
};

type CardTableProps = {
  cards: DashboardCard[];
};

const statusOptions = [
  { value: "semua", label: "Semua" },
  { value: "aktif", label: "Aktif" },
  { value: "terjual", label: "Terjual" },
  { value: "netral", label: "Netral" },
  { value: "nonaktif", label: "Nonaktif" },
] as const;

function StatusBadge({ status }: { status: DashboardCard["status"] }) {
  const styles = {
    aktif:
      "bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]",
    terjual:
      "bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]",
    netral:
      "bg-[var(--md-sys-color-surface-container-highest)] text-[var(--md-sys-color-on-surface-variant)]",
    nonaktif:
      "bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)]",
  } as const;

  return (
    <span
      className={cn(
        "inline-flex h-7 items-center rounded-full px-3 text-xs font-semibold capitalize",
        styles[status],
      )}
    >
      {status}
    </span>
  );
}

export function CardTable({ cards }: CardTableProps) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<(typeof statusOptions)[number]["value"]>("semua");

  const filteredCards = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return cards.filter((card) => {
      const statusMatches = status === "semua" || card.status === status;
      const queryMatches =
        normalizedQuery.length === 0 ||
        [card.id, card.business, card.owner].some((value) =>
          value.toLowerCase().includes(normalizedQuery),
        );

      return statusMatches && queryMatches;
    });
  }, [cards, query, status]);

  return (
    <div className="md3-card-high min-w-0 overflow-hidden">
      <div className="p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2 className="text-xl font-semibold">Daftar kartu terbaru</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Data langsung dari database Go Review.
            </p>
          </div>
          <Link href="/kartu-baru" className="md3-button-filled shrink-0">
            <Plus className="size-4" />
            Tambah kartu
          </Link>
        </div>

        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="md3-field w-full pl-11 pr-3 text-sm outline-none"
              placeholder="Cari ID, bisnis, atau pemilik"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto">
            {statusOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setStatus(option.value)}
                className={cn(
                  "md3-chip shrink-0",
                  status === option.value
                    ? "md3-chip-selected"
                    : "bg-transparent",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead className="bg-[var(--md-sys-color-surface-container-highest)] text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Card ID</th>
              <th className="px-4 py-3 font-medium">Bisnis</th>
              <th className="px-4 py-3 font-medium">Pemilik</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Tap</th>
              <th className="px-4 py-3 text-right font-medium">Scan</th>
              <th className="px-4 py-3 font-medium">Aktivasi</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {filteredCards.map((card) => (
              <tr key={card.id} className="border-t border-[var(--md-sys-color-outline-variant)] transition-colors hover:bg-[var(--md-sys-color-surface-container)]">
                <td className="px-4 py-4 font-medium">{card.id}</td>
                <td className="px-4 py-4">
                  <div className="font-medium">{card.business}</div>
                </td>
                <td className="px-4 py-4 text-muted-foreground">{card.owner}</td>
                <td className="px-4 py-4">
                  <StatusBadge status={card.status} />
                </td>
                <td className="px-4 py-4 text-right font-medium">{card.taps}</td>
                <td className="px-4 py-4 text-right font-medium">{card.scans}</td>
                <td className="px-4 py-4 text-muted-foreground">{card.activated}</td>
                <td className="px-4 py-4 text-right">
                  {card.status === "netral" ? (
                    <Link
                      href={"/kartu-baru?cardId=" + encodeURIComponent(card.id)}
                      className="md3-chip inline-flex items-center gap-1"
                      aria-label={"Catat penjualan kartu " + card.id}
                    >
                      <ShoppingBag className="size-3.5" aria-hidden="true" />
                      Jual
                    </Link>
                  ) : (
                    <Link
                      href={"/kartu/" + card.id.toLowerCase()}
                      className="md3-icon-button size-9"
                      aria-label={"Atur tujuan kartu " + card.id}
                      title="Atur tujuan kartu"
                    >
                      <Settings2 className="size-4" />
                    </Link>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredCards.length === 0 && (
        <div className="border-t border-[var(--md-sys-color-outline-variant)] px-4 py-10 text-center">
          <p className="text-sm font-medium">Tidak ada kartu yang cocok</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Ubah kata kunci atau pilih status lain.
          </p>
        </div>
      )}
    </div>
  );
}
