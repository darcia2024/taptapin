"use client";

import { Check, Loader2, MapPin, Search, Star, Store } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { MIN_BUSINESS_QUERY_LENGTH, type BusinessPlace } from "@/lib/activation";
import { searchBusinesses } from "@/lib/activation-api";
import { cn } from "@/lib/utils";

type BusinessSearchPanelProps = {
  selected: BusinessPlace | null;
  onSelect: (business: BusinessPlace) => void;
  label?: string;
  placeholder?: string;
  hint?: string;
  initialQuery?: string;
};

const SEARCH_DEBOUNCE_MS = 350;

function formatReviewCount(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value);
}

export function BusinessSearchPanel({
  selected,
  onSelect,
  label = "Cari bisnis di Google Maps",
  placeholder = "Contoh: Kopi Pagi Menteng",
  hint = "Ketik minimal 3 huruf. Pilih lokasi yang alamatnya sesuai agar link review mengarah ke cabang yang benar.",
  initialQuery = "",
}: BusinessSearchPanelProps) {
  const searchFieldId = useId();

  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<BusinessPlace[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const trimmedQuery = query.trim();
  const isQueryTooShort = trimmedQuery.length < MIN_BUSINESS_QUERY_LENGTH;

  useEffect(() => {
    if (isQueryTooShort) {
      setResults([]);
      setIsSearching(false);
      setHasSearched(false);
      return;
    }

    let ignore = false;
    setIsSearching(true);

    const timer = window.setTimeout(async () => {
      const found = await searchBusinesses(trimmedQuery);

      if (ignore) {
        return;
      }

      setResults(found);
      setHasSearched(true);
      setIsSearching(false);
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      ignore = true;
      window.clearTimeout(timer);
    };
  }, [trimmedQuery, isQueryTooShort]);

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <label htmlFor={searchFieldId} className="text-sm font-semibold text-foreground">
          {label}
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id={searchFieldId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={placeholder}
            autoComplete="off"
            aria-describedby={searchFieldId + "-hint"}
            className="md3-field w-full pl-11 pr-11 text-sm outline-none"
          />
          {isSearching ? (
            <Loader2
              className="absolute right-4 top-1/2 size-4 -translate-y-1/2 animate-spin text-[var(--md-sys-color-primary)]"
              aria-hidden="true"
            />
          ) : null}
        </div>
        <p id={searchFieldId + "-hint"} className="text-xs text-muted-foreground">
          {hint}
        </p>
      </div>

      <div aria-live="polite" className="min-h-[8rem]">
        {isQueryTooShort ? (
          <div className="flex flex-col items-center gap-2 rounded-[24px] border border-dashed border-[var(--md-sys-color-outline-variant)] p-8 text-center">
            <Store className="size-6 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm text-muted-foreground">
              Mulai ketik nama usaha untuk menampilkan pilihan dari Google Maps.
            </p>
          </div>
        ) : isSearching ? (
          <ul className="space-y-3">
            {[0, 1, 2].map((item) => (
              <li
                key={item}
                className="h-[86px] animate-pulse rounded-[24px] bg-[var(--md-sys-color-surface-container)]"
              />
            ))}
          </ul>
        ) : results.length === 0 && hasSearched ? (
          <div className="flex flex-col items-center gap-2 rounded-[24px] border border-dashed border-[var(--md-sys-color-outline-variant)] p-8 text-center">
            <Search className="size-6 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm font-semibold text-foreground">
              Bisnis &ldquo;{trimmedQuery}&rdquo; tidak ditemukan
            </p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Coba kata kunci lain, misalnya nama jalan atau nama usaha tanpa singkatan.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {results.map((business) => {
              const isSelected = selected?.placeId === business.placeId;

              return (
                <li key={business.placeId}>
                  <button
                    type="button"
                    onClick={() => onSelect(business)}
                    aria-pressed={isSelected}
                    className={cn(
                      "md3-state-layer flex w-full items-start gap-3 rounded-[24px] border p-4 text-left",
                      isSelected
                        ? "border-transparent bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]"
                        : "border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)]",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full",
                        isSelected
                          ? "bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]"
                          : "bg-[var(--md-sys-color-surface-container-highest)] text-[var(--md-sys-color-on-surface-variant)]",
                      )}
                    >
                      {isSelected ? (
                        <Check className="size-4" aria-hidden="true" />
                      ) : (
                        <MapPin className="size-4" aria-hidden="true" />
                      )}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{business.name}</span>
                      <span className="mt-0.5 block text-sm text-muted-foreground">
                        {business.address}
                      </span>
                      <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        {business.rating !== null ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-[var(--md-sys-color-primary)]">
                            <Star className="size-3.5 fill-current" aria-hidden="true" />
                            {business.rating.toLocaleString("id-ID", {
                              minimumFractionDigits: 1,
                            })}
                          </span>
                        ) : null}
                        {business.reviewCount !== null ? (
                          <span>{formatReviewCount(business.reviewCount)} ulasan</span>
                        ) : null}
                        <span>{business.category}</span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
