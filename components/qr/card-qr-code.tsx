"use client";

import { Check, Copy, Download, QrCode } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useRef, useState } from "react";
import { buildQrUrl } from "@/lib/activation";

type CardQrCodeProps = {
  cardId: string;
  /** Nama bisnis tujuan, ditampilkan sebagai konteks. */
  businessName?: string | null;
};

/** Ukuran sisi PNG hasil unduhan — cukup besar untuk dicetak di kartu. */
const PNG_EXPORT_SIZE = 1024;

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

export function CardQrCode({ cardId, businessName }: CardQrCodeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const qrUrl = buildQrUrl(cardId);
  const fileBaseName = "go-review-" + cardId.toLowerCase();

  function serializeSvg(): string | null {
    const svg = containerRef.current?.querySelector("svg");

    if (!svg) {
      return null;
    }

    const clone = svg.cloneNode(true) as SVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");

    return new XMLSerializer().serializeToString(clone);
  }

  function handleDownloadSvg() {
    const markup = serializeSvg();

    if (!markup) {
      setError("QR belum siap diunduh. Muat ulang halaman lalu coba lagi.");
      return;
    }

    setError(null);
    downloadBlob(new Blob([markup], { type: "image/svg+xml" }), fileBaseName + ".svg");
  }

  function handleDownloadPng() {
    const markup = serializeSvg();

    if (!markup) {
      setError("QR belum siap diunduh. Muat ulang halaman lalu coba lagi.");
      return;
    }

    setError(null);

    const image = new Image();
    const svgUrl =
      "data:image/svg+xml;charset=utf-8," + encodeURIComponent(markup);

    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = PNG_EXPORT_SIZE;
      canvas.height = PNG_EXPORT_SIZE;

      const context = canvas.getContext("2d");

      if (!context) {
        setError("Browser ini tidak bisa membuat file PNG. Pakai unduhan SVG.");
        return;
      }

      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, PNG_EXPORT_SIZE, PNG_EXPORT_SIZE);
      context.drawImage(image, 0, 0, PNG_EXPORT_SIZE, PNG_EXPORT_SIZE);

      canvas.toBlob((blob) => {
        if (blob) {
          downloadBlob(blob, fileBaseName + ".png");
        } else {
          setError("Gagal membuat file PNG. Pakai unduhan SVG.");
        }
      }, "image/png");
    };

    image.onerror = () => setError("Gagal membuat file PNG. Pakai unduhan SVG.");
    image.src = svgUrl;
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(qrUrl);
      setIsCopied(true);
      window.setTimeout(() => setIsCopied(false), 2000);
    } catch {
      setError("Tidak bisa menyalin otomatis. Salin manual dari teks di atas.");
    }
  }

  return (
    <section className="rounded-[24px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-5">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <QrCode className="size-4 text-[var(--md-sys-color-primary)]" aria-hidden="true" />
        QR code kartu
      </h3>
      <p className="mt-2 text-xs text-muted-foreground">
        QR ini yang dicetak pada kartu fisik. Isinya link Go Review — bukan link Google —
        jadi tujuan review bisa diganti kapan saja tanpa mencetak ulang kartu.
      </p>

      <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
        <div
          ref={containerRef}
          className="rounded-[20px] bg-white p-4 shadow-[var(--md-sys-elevation-1)]"
        >
          <QRCodeSVG
            value={qrUrl}
            size={176}
            level="M"
            marginSize={0}
            bgColor="#ffffff"
            fgColor="#0d1b17"
            title={"QR code kartu " + cardId}
          />
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <p className="text-xs text-muted-foreground">Card ID</p>
            <p className="text-sm font-semibold text-foreground">{cardId}</p>
          </div>

          {businessName ? (
            <div>
              <p className="text-xs text-muted-foreground">Mengarah ke</p>
              <p className="text-sm font-medium text-foreground">{businessName}</p>
            </div>
          ) : null}

          <div>
            <p className="text-xs text-muted-foreground">Isi QR</p>
            <p className="break-all text-sm font-medium text-foreground">{qrUrl}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={handleDownloadSvg} className="md3-button-filled">
              <Download className="size-4" aria-hidden="true" />
              Unduh SVG
            </button>
            <button type="button" onClick={handleDownloadPng} className="md3-button-tonal">
              <Download className="size-4" aria-hidden="true" />
              PNG
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="md3-button-tonal"
              aria-label={"Salin link QR kartu " + cardId}
            >
              {isCopied ? (
                <>
                  <Check className="size-4" aria-hidden="true" />
                  Tersalin
                </>
              ) : (
                <>
                  <Copy className="size-4" aria-hidden="true" />
                  Salin link
                </>
              )}
            </button>
          </div>

          <p className="text-xs text-muted-foreground">
            Untuk dicetak, pakai SVG — hasilnya tetap tajam di ukuran berapa pun.
          </p>
        </div>
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-[16px] bg-[var(--md-sys-color-error-container)] p-3 text-xs text-[var(--md-sys-color-on-error-container)]"
        >
          {error}
        </p>
      ) : null}

      <p aria-live="polite" className="sr-only">
        {isCopied ? "Link QR tersalin." : ""}
      </p>
    </section>
  );
}
