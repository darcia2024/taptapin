"use client";

import {
  AlertCircle,
  Download,
  Loader2,
  Plus,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useId, useState } from "react";
import { CardQrCode } from "@/components/qr/card-qr-code";
import { cn } from "@/lib/utils";

type GeneratedCard = {
  cardId: string;
  activationCode: string;
  nfcUrl: string;
  qrUrl: string;
};

type GenerateResponse =
  | { ok: true; batchPrefix: string; cards: GeneratedCard[] }
  | { ok: false; message: string };

const MAX_BATCH_SIZE = 200;

function toCsv(rows: GeneratedCard[]): string {
  const header = ["card_id", "kode_aktivasi", "link_nfc", "link_qr"];
  const body = rows.map((row) =>
    [row.cardId, row.activationCode, row.nfcUrl, row.qrUrl].join(","),
  );

  return [header.join(","), ...body].join("\r\n");
}

export function CardGenerator() {
  const quantityFieldId = useId();

  const [quantity, setQuantity] = useState("10");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [batch, setBatch] = useState<{ prefix: string; cards: GeneratedCard[] } | null>(null);
  const [previewCardId, setPreviewCardId] = useState<string | null>(null);

  async function handleGenerate() {
    const parsed = Number(quantity);

    if (!Number.isInteger(parsed) || parsed < 1 || parsed > MAX_BATCH_SIZE) {
      setError("Jumlah kartu harus antara 1 dan " + MAX_BATCH_SIZE + ".");
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch("/api/admin/cards/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity: parsed }),
      });

      const payload = (await response.json()) as GenerateResponse;

      if (!payload.ok) {
        setError(payload.message);
        return;
      }

      setBatch({ prefix: payload.batchPrefix, cards: payload.cards });
      setPreviewCardId(payload.cards[0]?.cardId ?? null);
    } catch {
      setError("Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.");
    } finally {
      setIsGenerating(false);
    }
  }

  function handleDownloadCsv() {
    if (!batch) {
      return;
    }

    const blob = new Blob(["﻿" + toCsv(batch.cards)], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "go-review-batch-" + batch.prefix.toLowerCase() + ".csv";
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <section className="md3-card-high p-5 md:p-8">
        <h2 className="text-lg font-semibold text-foreground">Buat kartu baru</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Kartu dibuat dalam kondisi <span className="font-medium">netral</span> — belum
          terhubung ke bisnis mana pun. Setiap kartu mendapat Card ID dan Kode Aktivasi Unik
          yang dicetak pada kartu fisik.
        </p>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <label
              htmlFor={quantityFieldId}
              className="text-sm font-semibold text-foreground"
            >
              Jumlah kartu
            </label>
            <input
              id={quantityFieldId}
              type="number"
              min={1}
              max={MAX_BATCH_SIZE}
              inputMode="numeric"
              value={quantity}
              onChange={(event) => {
                setQuantity(event.target.value);
                setError(null);
              }}
              className="md3-field w-full px-4 text-sm outline-none sm:w-40"
            />
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={isGenerating}
            className={cn("md3-button-filled w-full sm:w-auto", isGenerating && "opacity-70")}
          >
            {isGenerating ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Membuat kartu
              </>
            ) : (
              <>
                <Plus className="size-4" aria-hidden="true" />
                Buat kartu
              </>
            )}
          </button>
        </div>

        <p className="mt-2 text-xs text-muted-foreground">
          Maksimal {MAX_BATCH_SIZE} kartu per batch.
        </p>

        {error ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-3 rounded-[20px] bg-[var(--md-sys-color-error-container)] p-4 text-sm text-[var(--md-sys-color-on-error-container)]"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>{error}</p>
          </div>
        ) : null}
      </section>

      {batch ? (
        <>
          <section
            role="alert"
            className="flex items-start gap-3 rounded-[24px] bg-[var(--md-sys-color-error-container)] p-5 text-sm text-[var(--md-sys-color-on-error-container)]"
          >
            <ShieldAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="font-semibold">Simpan kode aktivasi sekarang</p>
              <p className="mt-1">
                Kode aktivasi disimpan dalam bentuk hash di database, jadi{" "}
                <span className="font-semibold">tidak bisa ditampilkan lagi</span> setelah
                halaman ini ditutup. Unduh CSV-nya sebelum lanjut.
              </p>
            </div>
          </section>

          <section className="md3-card-high p-5 md:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
                  <Sparkles
                    className="size-4 text-[var(--md-sys-color-primary)]"
                    aria-hidden="true"
                  />
                  {batch.cards.length} kartu batch {batch.prefix}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Serahkan file CSV ini ke percetakan kartu.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="md3-button-filled shrink-0"
              >
                <Download className="size-4" aria-hidden="true" />
                Unduh CSV
              </button>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                <thead className="bg-[var(--md-sys-color-surface-container-highest)] text-xs text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Card ID</th>
                    <th className="px-4 py-3 font-medium">Kode Aktivasi</th>
                    <th className="px-4 py-3 font-medium">Link kartu (NFC &amp; QR)</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {batch.cards.map((card) => (
                    <tr
                      key={card.cardId}
                      className="border-t border-[var(--md-sys-color-outline-variant)]"
                    >
                      <td className="px-4 py-3 font-medium">{card.cardId}</td>
                      <td className="px-4 py-3 font-semibold tracking-[0.2em]">
                        {card.activationCode}
                      </td>
                      <td className="px-4 py-3 break-all text-xs text-muted-foreground">
                        {card.nfcUrl}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setPreviewCardId(card.cardId)}
                          className={cn(
                            "md3-chip",
                            previewCardId === card.cardId && "md3-chip-selected",
                          )}
                        >
                          QR
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {previewCardId ? <CardQrCode cardId={previewCardId} /> : null}
        </>
      ) : null}
    </div>
  );
}
