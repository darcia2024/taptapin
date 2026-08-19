import { QrCode, SmartphoneNfc } from "lucide-react";

type OwnerAccessBreakdownProps = {
  nfc: number;
  qr: number;
};

export function OwnerAccessBreakdown({ nfc, qr }: OwnerAccessBreakdownProps) {
  const total = nfc + qr;
  const nfcShare = total > 0 ? Math.round((nfc / total) * 100) : 0;
  const qrShare = total > 0 ? 100 - nfcShare : 0;

  return (
    <section className="md3-card-high p-5">
      <div>
        <p className="text-sm text-muted-foreground">Total tap/scan</p>
        <p className="mt-2 text-4xl font-semibold">{total.toLocaleString("id-ID")}</p>
      </div>

      <div className="mt-5 h-3 overflow-hidden rounded-full bg-muted">
        <div className="flex h-full">
          <div className="bg-[var(--md-sys-color-primary)]" style={{ width: `${nfcShare}%` }} />
          <div
            className="bg-[var(--md-sys-color-on-surface-variant)]"
            style={{ width: `${qrShare}%` }}
          />
        </div>
      </div>

      {total === 0 && (
        <p className="mt-3 rounded-[18px] border border-dashed border-[var(--md-sys-color-outline-variant)] px-3 py-2 text-sm text-muted-foreground">
          Belum ada tap atau scan dari kartu aktif.
        </p>
      )}

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-[20px] bg-[var(--md-sys-color-surface-container-highest)] p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">NFC tap</p>
              <p className="mt-1 text-2xl font-semibold">{nfc.toLocaleString("id-ID")}</p>
            </div>
            <div className="flex size-10 items-center justify-center rounded-[18px] bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
              <SmartphoneNfc className="size-5" />
            </div>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">{nfcShare}% dari total akses</p>
        </div>

        <div className="rounded-[20px] bg-[var(--md-sys-color-surface-container-highest)] p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">QR scan</p>
              <p className="mt-1 text-2xl font-semibold">{qr.toLocaleString("id-ID")}</p>
            </div>
            <div className="flex size-10 items-center justify-center rounded-[18px] bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]">
              <QrCode className="size-5" />
            </div>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">{qrShare}% dari total akses</p>
        </div>
      </div>
    </section>
  );
}
