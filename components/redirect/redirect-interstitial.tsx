"use client";

import { ExternalLink, Star } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type RedirectInterstitialProps = {
  cardId: string;
  businessName: string;
  reviewUrl: string;
  /** Sumber akses: QR memakai `?src=qr`, tap NFC memakai default. */
  eventType: "nfc" | "qr";
};

/** Jeda singkat supaya pelanggan sempat membaca nama bisnisnya. */
const REDIRECT_DELAY_MS = 1200;

export function RedirectInterstitial({
  cardId,
  businessName,
  reviewUrl,
  eventType,
}: RedirectInterstitialProps) {
  const hasStarted = useRef(false);
  const [isRedirecting, setIsRedirecting] = useState(true);

  useEffect(() => {
    // Strict Mode menjalankan effect dua kali di development; tanpa penjaga ini
    // satu tap akan tercatat sebagai dua event.
    if (hasStarted.current) {
      return;
    }

    hasStarted.current = true;

    let redirectTimer = 0;

    async function recordThenRedirect() {
      try {
        await fetch("/api/cards/" + encodeURIComponent(cardId) + "/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: eventType }),
          keepalive: true,
        });
      } catch {
        // Pencatatan statistik tidak boleh menghalangi pelanggan menulis ulasan.
      }

      redirectTimer = window.setTimeout(() => {
        window.location.replace(reviewUrl);
      }, REDIRECT_DELAY_MS);
    }

    void recordThenRedirect();

    const fallbackTimer = window.setTimeout(() => setIsRedirecting(false), 4000);

    return () => {
      window.clearTimeout(redirectTimer);
      window.clearTimeout(fallbackTimer);
    };
  }, [cardId, eventType, reviewUrl]);

  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
        <Star className="size-8 fill-current" aria-hidden="true" />
      </span>

      <div>
        <p className="text-sm text-muted-foreground">Terima kasih sudah berkunjung ke</p>
        <h1 className="mt-1 text-2xl font-semibold leading-tight text-foreground sm:text-3xl">
          {businessName}
        </h1>
      </div>

      <p className="max-w-sm text-sm text-muted-foreground">
        {isRedirecting
          ? "Mengarahkan kamu ke halaman ulasan Google…"
          : "Halaman ulasan tidak terbuka otomatis. Gunakan tombol di bawah."}
      </p>

      <div
        className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-[var(--md-sys-color-surface-container-highest)]"
        role="progressbar"
        aria-label="Mengarahkan ke halaman ulasan Google"
        aria-valuetext={isRedirecting ? "Sedang mengarahkan" : "Menunggu tindakan kamu"}
      >
        <span
          className={
            isRedirecting
              ? "block h-full w-full origin-left animate-[grow_1.2s_ease-out_forwards] rounded-full bg-[var(--md-sys-color-primary)]"
              : "block h-full w-full rounded-full bg-[var(--md-sys-color-outline-variant)]"
          }
        />
      </div>

      <a href={reviewUrl} className="md3-button-filled w-full sm:w-auto" rel="noreferrer">
        Tulis ulasan di Google
        <ExternalLink className="size-4" aria-hidden="true" />
      </a>

      <p className="text-xs text-muted-foreground">
        Kartu {cardId} · Didukung oleh <span className="font-semibold">Go Review</span>
      </p>
    </div>
  );
}
