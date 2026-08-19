"use client";

import {
  AlertCircle,
  Check,
  ExternalLink,
  Link2,
  Loader2,
  MapPin,
  Save,
  Store,
} from "lucide-react";
import { useState } from "react";
import { BusinessSearchPanel } from "@/components/business/business-search-panel";
import { CardQrCode } from "@/components/qr/card-qr-code";
import type { BusinessPlace } from "@/lib/activation";
import type { CardDestination } from "@/lib/card-destination";
import { cn } from "@/lib/utils";

type CardDestinationManagerProps = {
  destination: CardDestination;
  /** Nama dasar bisnis saat ini, dipakai untuk menawarkan cabang lain. */
  currentBaseName: string;
};

type Mode = "ganti-bisnis" | "pindah-cabang";

const modes: { id: Mode; label: string; description: string }[] = [
  {
    id: "ganti-bisnis",
    label: "Ganti bisnis",
    description: "Arahkan kartu ke usaha yang berbeda.",
  },
  {
    id: "pindah-cabang",
    label: "Pindah ke cabang",
    description: "Pindahkan kartu ke cabang lain milik usaha yang sama.",
  },
];

export function CardDestinationManager({
  destination,
  currentBaseName,
}: CardDestinationManagerProps) {
  const [current, setCurrent] = useState(destination);
  const [mode, setMode] = useState<Mode>("ganti-bisnis");
  const [selected, setSelected] = useState<BusinessPlace | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedName, setSavedName] = useState<string | null>(null);

  const isUnchanged = selected !== null && selected.placeId === current.googlePlaceId;

  function switchMode(next: Mode) {
    setMode(next);
    setSelected(null);
    setError(null);
    setSavedName(null);
  }

  async function handleSave() {
    if (!selected || isSaving || isUnchanged) {
      return;
    }

    setIsSaving(true);
    setError(null);
    setSavedName(null);

    try {
      const response = await fetch(
        "/api/cards/" + encodeURIComponent(current.cardId) + "/destination",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ business: selected }),
        },
      );

      const payload = (await response.json()) as
        | { ok: true; destination: CardDestination }
        | { ok: false; message: string };

      if (!payload.ok) {
        setError(payload.message);
        return;
      }

      setCurrent(payload.destination);
      setSavedName(payload.destination.businessName);
      setSelected(null);
    } catch {
      setError("Tidak bisa menyimpan perubahan. Periksa koneksi lalu coba lagi.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="md3-card p-5 md:p-6">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Store className="size-4 text-[var(--md-sys-color-primary)]" aria-hidden="true" />
          Tujuan kartu saat ini
        </h2>

        <p className="mt-3 text-xl font-semibold text-foreground">{current.businessName}</p>

        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">Google Place ID</dt>
            <dd className="break-all text-sm font-medium text-foreground">
              {current.googlePlaceId}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">Aktif sejak</dt>
            <dd className="text-sm font-medium text-foreground">
              {current.activatedAt ?? "-"}
            </dd>
          </div>
        </dl>

        <div className="mt-5 rounded-[20px] bg-[var(--md-sys-color-surface-container)] p-4">
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Link2 className="size-3.5" aria-hidden="true" />
            Link pada kartu fisik — tidak pernah berubah
          </p>
          <p className="mt-1 break-all text-sm font-medium text-foreground">
            {current.redirectUrl}
          </p>

          {current.reviewUrl ? (
            <a
              href={current.reviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1 break-all text-sm font-medium text-[var(--md-sys-color-primary)] underline underline-offset-2"
            >
              Buka halaman ulasan tujuan
              <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </section>

      <CardQrCode cardId={current.cardId} businessName={current.businessName} />

      <section className="md3-card-high p-5 md:p-8">
        <h2 className="text-lg font-semibold text-foreground">Ubah tujuan kartu</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Perubahan langsung berlaku dari sistem. Kartu fisik tidak perlu dicetak atau
          diprogram ulang.
        </p>

        <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Cara mengubah tujuan">
          {modes.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={mode === item.id}
              onClick={() => switchMode(item.id)}
              className={cn("md3-chip", mode === item.id && "md3-chip-selected")}
            >
              {item.label}
            </button>
          ))}
        </div>

        <p className="mt-3 text-sm text-muted-foreground">
          {modes.find((item) => item.id === mode)?.description}
        </p>

        <div className="mt-5">
          <BusinessSearchPanel
            key={mode}
            selected={selected}
            onSelect={(business) => {
              setSelected(business);
              setError(null);
              setSavedName(null);
            }}
            label={mode === "pindah-cabang" ? "Cari cabang lain" : "Cari bisnis baru"}
            placeholder={
              mode === "pindah-cabang" ? currentBaseName : "Contoh: Kopi Pagi Menteng"
            }
            hint={
              mode === "pindah-cabang"
                ? "Kolom sudah diisi dengan nama usaha ini. Pilih cabang yang alamatnya sesuai."
                : "Ketik minimal 3 huruf, lalu pilih usaha tujuan yang baru."
            }
            initialQuery={mode === "pindah-cabang" ? currentBaseName : ""}
          />
        </div>

        {selected ? (
          <div className="mt-5 flex items-start gap-3 rounded-[20px] bg-[var(--md-sys-color-secondary-container)] p-4 text-sm text-[var(--md-sys-color-on-secondary-container)]">
            <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p className="min-w-0">
              {isUnchanged ? (
                <>
                  <span className="font-semibold">{selected.name}</span> sudah menjadi tujuan
                  kartu ini. Pilih bisnis lain kalau ingin mengubahnya.
                </>
              ) : (
                <>
                  Tujuan baru: <span className="font-semibold">{selected.name}</span>
                  <span className="mt-0.5 block opacity-90">{selected.address}</span>
                </>
              )}
            </p>
          </div>
        ) : null}

        {savedName ? (
          <div
            role="status"
            className="mt-5 flex items-start gap-3 rounded-[20px] bg-[var(--md-sys-color-primary-container)] p-4 text-sm text-[var(--md-sys-color-on-primary-container)]"
          >
            <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>
              Tujuan kartu berhasil diubah ke{" "}
              <span className="font-semibold">{savedName}</span>. Tap dan scan berikutnya
              langsung mengarah ke sana.
            </p>
          </div>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="mt-5 flex items-start gap-3 rounded-[20px] bg-[var(--md-sys-color-error-container)] p-4 text-sm text-[var(--md-sys-color-on-error-container)]"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>{error}</p>
          </div>
        ) : null}

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={handleSave}
            disabled={!selected || isUnchanged || isSaving}
            className={cn(
              "md3-button-filled w-full sm:w-auto",
              (!selected || isUnchanged || isSaving) && "opacity-40",
              (!selected || isUnchanged) && !isSaving && "pointer-events-none",
            )}
          >
            {isSaving ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Menyimpan
              </>
            ) : (
              <>
                <Save className="size-4" aria-hidden="true" />
                Simpan tujuan kartu
              </>
            )}
          </button>
        </div>
      </section>
    </div>
  );
}
