"use client";

import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";
import { BusinessSearchPanel } from "@/components/business/business-search-panel";
import type { BusinessPlace } from "@/lib/activation";
import { cn } from "@/lib/utils";

type BusinessSearchStepProps = {
  selected: BusinessPlace | null;
  onSelect: (business: BusinessPlace | null) => void;
  onBack: () => void;
  onContinue: () => void;
};

export function BusinessSearchStep({
  selected,
  onSelect,
  onBack,
  onContinue,
}: BusinessSearchStepProps) {
  return (
    <div className="space-y-5">
      {selected ? (
        <div className="flex flex-col gap-3 rounded-[24px] bg-[var(--md-sys-color-secondary-container)] p-4 text-[var(--md-sys-color-on-secondary-container)] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]">
              <Check className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide opacity-80">
                Bisnis terpilih
              </p>
              <p className="mt-0.5 truncate text-base font-semibold">{selected.name}</p>
              <p className="mt-0.5 text-sm opacity-90">{selected.address}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelect(null)}
            className="md3-button-tonal shrink-0 bg-[var(--md-sys-color-surface-container-low)]"
          >
            <X className="size-4" aria-hidden="true" />
            Ganti pilihan
          </button>
        </div>
      ) : null}

      <BusinessSearchPanel selected={selected} onSelect={onSelect} />

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button type="button" onClick={onBack} className="md3-button-tonal w-full sm:w-auto">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Kembali
        </button>

        <button
          type="button"
          onClick={onContinue}
          disabled={!selected}
          className={cn(
            "md3-button-filled w-full sm:w-auto",
            !selected && "pointer-events-none opacity-40",
          )}
        >
          Lanjut ke konfirmasi
          <ArrowRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
