"use client";

import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Check,
  CreditCard,
  ExternalLink,
  Link2,
  Loader2,
  LogIn,
  MapPin,
  Store,
  UserCheck,
  UserX,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useState } from "react";
import {
  buildRedirectUrl,
  type ActivationCard,
  type ActivationSummary,
  type BusinessPlace,
} from "@/lib/activation";
import {
  activateCard,
} from "@/lib/activation-api";
import { cn } from "@/lib/utils";

type ActivationConfirmStepProps = {
  card: ActivationCard;
  activationCode: string;
  business: BusinessPlace;
  /** Akun pemilik yang sedang masuk, kalau ada. */
  viewer: { name: string; email: string } | null;
  onBack: () => void;
  onActivated: (activation: ActivationSummary) => void;
};

type SummaryRow = {
  label: string;
  value: string;
};

function SummaryPanel({
  title,
  icon: Icon,
  rows,
}: {
  title: string;
  icon: typeof CreditCard;
  rows: SummaryRow[];
}) {
  return (
    <section className="rounded-[24px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-5">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Icon className="size-4 text-[var(--md-sys-color-primary)]" aria-hidden="true" />
        {title}
      </h3>
      <dl className="mt-4 space-y-3">
        {rows.map((row) => (
          <div key={row.label} className="flex flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">{row.label}</dt>
            <dd className="break-words text-sm font-medium text-foreground">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function ActivationConfirmStep({
  card,
  activationCode,
  business,
  viewer,
  onBack,
  onActivated,
}: ActivationConfirmStepProps) {
  const confirmCheckboxId = useId();
  const pathname = usePathname();

  const [isConfirmed, setIsConfirmed] = useState(false);
  const [isActivating, setIsActivating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const redirectUrl = buildRedirectUrl(card.cardId);

  async function handleActivate() {
    if (!isConfirmed || isActivating) {
      return;
    }

    setIsActivating(true);
    setError(null);

    try {
      const result = await activateCard({
        cardId: card.cardId,
        activationCode,
        business,
      });

      if (!result.ok) {
        setError(result.message);
        return;
      }

      onActivated(result.activation);
    } finally {
      setIsActivating(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <SummaryPanel
          title="Data kartu"
          icon={CreditCard}
          rows={[
            { label: "Card ID", value: card.cardId },
            { label: "Status saat ini", value: card.status },
            { label: "Pemilik", value: card.ownerName ?? "Belum tercatat" },
            { label: "Tanggal pembelian", value: card.purchasedAt ?? "-" },
          ]}
        />

        <SummaryPanel
          title="Bisnis tujuan"
          icon={Store}
          rows={[
            { label: "Nama bisnis", value: business.name },
            { label: "Alamat", value: business.address },
            { label: "Kategori", value: business.category },
            { label: "Google Place ID", value: business.placeId },
          ]}
        />
      </div>

      <section className="rounded-[24px] bg-[var(--md-sys-color-surface-container)] p-5">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Link2 className="size-4 text-[var(--md-sys-color-primary)]" aria-hidden="true" />
          Tujuan tap dan scan
        </h3>
        <p className="mt-3 text-xs text-muted-foreground">
          Kartu fisik menyimpan link Go Review berikut, jadi tujuan bisa diubah kapan saja
          tanpa mencetak ulang kartu.
        </p>
        <p className="mt-1 break-all text-sm font-medium text-foreground">{redirectUrl}</p>

        <div className="mt-4 flex items-start gap-2 text-sm">
          <MapPin
            className="mt-0.5 size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <span className="min-w-0">
            <span className="block text-xs text-muted-foreground">
              Diteruskan ke halaman review Google
            </span>
            <a
              href={business.reviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-0.5 inline-flex items-center gap-1 break-all font-medium text-[var(--md-sys-color-primary)] underline underline-offset-2"
            >
              {business.reviewUrl}
              <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
            </a>
          </span>
        </div>
      </section>

      {viewer ? (
        <div className="flex items-start gap-3 rounded-[20px] bg-[var(--md-sys-color-secondary-container)] p-4 text-sm text-[var(--md-sys-color-on-secondary-container)]">
          <UserCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p className="min-w-0">
            Kartu akan ditautkan ke akun{" "}
            <span className="font-semibold">{viewer.email}</span>, jadi langsung muncul di
            dashboard pemilik usaha kamu.
          </p>
        </div>
      ) : (
        <div className="rounded-[20px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container)] p-4 text-sm">
          <div className="flex items-start gap-3">
            <UserX
              className="mt-0.5 size-4 shrink-0 text-[var(--md-sys-color-on-surface-variant)]"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="font-medium text-foreground">Belum masuk ke akun pemilik</p>
              <p className="mt-1 text-muted-foreground">
                Kartu tetap bisa diaktifkan — ini jalur aktivasi oleh Admin Go Review. Tapi
                kartu tidak akan muncul di dashboard pemilik mana pun sampai ditautkan.
              </p>
            </div>
          </div>
          <Link
            href={"/masuk?next=" + encodeURIComponent(pathname)}
            className="md3-button-tonal mt-3"
          >
            <LogIn className="size-4" aria-hidden="true" />
            Masuk dulu sebagai pemilik
          </Link>
        </div>
      )}

      <label
        htmlFor={confirmCheckboxId}
        className={cn(
          "md3-state-layer flex cursor-pointer items-start gap-3 rounded-[20px] border p-4 text-sm",
          isConfirmed
            ? "border-transparent bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]"
            : "border-[var(--md-sys-color-outline-variant)]",
        )}
      >
        <span className="relative mt-0.5 flex size-5 shrink-0 items-center justify-center">
          <input
            id={confirmCheckboxId}
            type="checkbox"
            checked={isConfirmed}
            onChange={(event) => {
              setIsConfirmed(event.target.checked);
              setError(null);
            }}
            className="peer size-5 cursor-pointer appearance-none rounded-[6px] border-2 border-[var(--md-sys-color-outline)] checked:border-[var(--md-sys-color-primary)] checked:bg-[var(--md-sys-color-primary)]"
          />
          <Check
            className="pointer-events-none absolute size-3.5 text-[var(--md-sys-color-on-primary)] opacity-0 peer-checked:opacity-100"
            aria-hidden="true"
          />
        </span>
        <span>
          Saya sudah memeriksa data kartu dan bisnis di atas, dan yakin kartu ini akan
          diarahkan ke halaman review{" "}
          <span className="font-semibold">{business.name}</span>.
        </span>
      </label>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-[20px] bg-[var(--md-sys-color-error-container)] p-4 text-sm text-[var(--md-sys-color-on-error-container)]"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{error}</p>
        </div>
      ) : null}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onBack}
          disabled={isActivating}
          className={cn(
            "md3-button-tonal w-full sm:w-auto",
            isActivating && "pointer-events-none opacity-40",
          )}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Kembali
        </button>

        <button
          type="button"
          onClick={handleActivate}
          disabled={!isConfirmed || isActivating}
          className={cn(
            "md3-button-filled w-full sm:w-auto",
            (!isConfirmed || isActivating) && "opacity-40",
            !isConfirmed && !isActivating && "pointer-events-none",
          )}
        >
          {isActivating ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Mengaktifkan kartu
            </>
          ) : (
            <>
              <BadgeCheck className="size-4" aria-hidden="true" />
              Aktifkan kartu
            </>
          )}
        </button>
      </div>

      <p aria-live="polite" className="sr-only">
        {isActivating ? "Sedang mengaktifkan kartu." : ""}
      </p>
    </div>
  );
}
