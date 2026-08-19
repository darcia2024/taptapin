import { CreditCard, QrCode, Settings2, SmartphoneNfc } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export type OwnerCard = {
  id: string;
  location: string;
  status: "aktif" | "terjual" | "netral" | "nonaktif";
  taps: number;
  scans: number;
  lastSeen: string;
};

type OwnerCardListProps = {
  cards: OwnerCard[];
};

function StatusBadge({ status }: { status: OwnerCard["status"] }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-3 py-1 text-xs font-semibold capitalize",
        status === "aktif"
          ? "bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]"
          : status === "nonaktif"
            ? "bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)]"
            : "bg-[var(--md-sys-color-surface-container-highest)] text-[var(--md-sys-color-on-surface-variant)]",
      )}
    >
      {status}
    </span>
  );
}

export function OwnerCardList({ cards }: OwnerCardListProps) {
  return (
    <aside className="md3-card p-5">
      <h2 className="text-xl font-semibold">Kartu milik usaha</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Status dan performa per titik penempatan kartu.
      </p>

      {cards.length === 0 && (
        <div className="mt-4 rounded-[24px] border border-dashed border-[var(--md-sys-color-outline-variant)] px-4 py-8 text-center">
          <div className="mx-auto flex size-10 items-center justify-center rounded-[18px] bg-[var(--md-sys-color-surface-container-highest)] text-muted-foreground">
            <CreditCard className="size-5" />
          </div>
          <p className="mt-3 text-sm font-medium">Belum ada kartu terhubung</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Kartu akan tampil setelah aktivasi pertama berhasil.
          </p>
        </div>
      )}

      <div className="mt-4 space-y-3">
        {cards.map((card) => (
          <div key={card.id} className="rounded-[24px] bg-[var(--md-sys-color-surface-container)] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">{card.id}</p>
                <p className="mt-1 text-xs text-muted-foreground">{card.location}</p>
              </div>
              <StatusBadge status={card.status} />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-[18px] bg-[var(--md-sys-color-surface-container-highest)] p-3">
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <SmartphoneNfc className="size-3.5" />
                  Tap
                </p>
                <p className="mt-1 font-semibold">{card.taps.toLocaleString("id-ID")}</p>
              </div>
              <div className="rounded-[18px] bg-[var(--md-sys-color-surface-container-highest)] p-3">
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <QrCode className="size-3.5" />
                  Scan
                </p>
                <p className="mt-1 font-semibold">{card.scans.toLocaleString("id-ID")}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                Aktivitas terakhir {card.lastSeen}
              </p>
              {card.status === "aktif" ? (
                <Link
                  href={"/kartu/" + card.id.toLowerCase()}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--md-sys-color-primary)] underline underline-offset-2"
                >
                  <Settings2 className="size-3.5" aria-hidden="true" />
                  Ubah tujuan
                </Link>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
