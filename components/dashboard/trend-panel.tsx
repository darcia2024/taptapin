"use client";

import { Download, Loader2 } from "lucide-react";
import { useMemo, useState } from "react";
import { TrendChart } from "@/components/dashboard/trend-chart";
import { cn } from "@/lib/utils";

type TrendPoint = { date: string; nfc: number; qr: number };

type TrendPanelProps = {
  /** Endpoint yang mengembalikan `{ data: { trend: TrendPoint[] } }`. */
  endpoint: string;
  initialTrend: TrendPoint[];
  initialDays: number;
  /** Prefix nama file CSV, contoh: "go-review-laporan-kopi-pagi-menteng". */
  reportFileName: string;
};

const PERIOD_OPTIONS = [
  { days: 7, label: "7 hari" },
  { days: 30, label: "30 hari" },
  { days: 90, label: "90 hari" },
];

function formatDayLabel(isoDate: string, days: number): string {
  const date = new Date(isoDate + "T00:00:00");

  if (days <= 7) {
    return new Intl.DateTimeFormat("id-ID", { weekday: "short" }).format(date);
  }

  return new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short" }).format(date);
}

function toCsv(trend: TrendPoint[]): string {
  const header = ["tanggal", "tap_nfc", "scan_qr", "total"];
  const rows = trend.map((point) =>
    [point.date, point.nfc, point.qr, point.nfc + point.qr].join(","),
  );
  const totalNfc = trend.reduce((sum, point) => sum + point.nfc, 0);
  const totalQr = trend.reduce((sum, point) => sum + point.qr, 0);
  const footer = ["TOTAL", totalNfc, totalQr, totalNfc + totalQr].join(",");

  return [header.join(","), ...rows, footer].join("\r\n");
}

export function TrendPanel({
  endpoint,
  initialTrend,
  initialDays,
  reportFileName,
}: TrendPanelProps) {
  const [days, setDays] = useState(initialDays);
  const [trend, setTrend] = useState(initialTrend);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePeriodChange(nextDays: number) {
    if (nextDays === days || isLoading) {
      return;
    }

    setDays(nextDays);
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(endpoint + "?days=" + nextDays, { cache: "no-store" });

      if (!response.ok) {
        throw new Error("request gagal");
      }

      const payload = (await response.json()) as { data?: { trend?: TrendPoint[] } };
      setTrend(payload.data?.trend ?? []);
    } catch {
      setError("Gagal memuat data periode ini. Coba lagi.");
    } finally {
      setIsLoading(false);
    }
  }

  function handleDownloadReport() {
    const blob = new Blob(["﻿" + toCsv(trend)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = reportFileName + "-" + days + "hari.csv";
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  const chartData = useMemo(
    () =>
      trend.map((point) => ({
        day: formatDayLabel(point.date, days),
        nfc: point.nfc,
        qr: point.qr,
      })),
    [trend, days],
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Pilih periode grafik">
          {PERIOD_OPTIONS.map((option) => (
            <button
              key={option.days}
              type="button"
              onClick={() => handlePeriodChange(option.days)}
              aria-pressed={days === option.days}
              className={cn("md3-chip", days === option.days && "md3-chip-selected")}
            >
              {option.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleDownloadReport}
          disabled={trend.length === 0}
          className={cn(
            "md3-button-tonal",
            trend.length === 0 && "pointer-events-none opacity-40",
          )}
        >
          <Download className="size-4" aria-hidden="true" />
          Unduh laporan (CSV)
        </button>
      </div>

      {error ? (
        <p role="alert" className="text-sm text-[var(--md-sys-color-on-error-container)]">
          {error}
        </p>
      ) : null}

      <div className={cn("relative", isLoading && "opacity-60")}>
        <TrendChart data={chartData} periodLabel={days + " hari terakhir"} />
        {isLoading ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <Loader2 className="size-6 animate-spin text-[var(--md-sys-color-primary)]" aria-hidden="true" />
          </div>
        ) : null}
      </div>
    </div>
  );
}
