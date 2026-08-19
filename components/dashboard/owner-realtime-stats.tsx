"use client";

import { Activity, CreditCard, Pause, Play, QrCode, SmartphoneNfc } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CardSummaryGrid } from "@/components/dashboard/card-summary-grid";
import { OwnerAccessBreakdown } from "@/components/dashboard/owner-access-breakdown";
import { cn } from "@/lib/utils";

type OwnerRealtimeStatsProps = {
  activeCards: number;
  initialNfc: number;
  initialQr: number;
};

type ScanPayload = {
  eventType: "nfc" | "qr";
};

/**
 * Angka awal datang dari server, lalu diperbarui lewat SSE
 * `/api/owner/dashboard/realtime` setiap ada tap atau scan pada kartu pemilik ini.
 */
export function OwnerRealtimeStats({
  activeCards,
  initialNfc,
  initialQr,
}: OwnerRealtimeStatsProps) {
  const [nfc, setNfc] = useState(initialNfc);
  const [qr, setQr] = useState(initialQr);
  const [isRunning, setIsRunning] = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!isRunning) {
      setIsConnected(false);
      return;
    }

    const source = new EventSource("/api/owner/dashboard/realtime");

    source.addEventListener("open", () => setIsConnected(true));

    source.addEventListener("scan", (event) => {
      try {
        const payload = JSON.parse((event as MessageEvent).data) as ScanPayload;

        if (payload.eventType === "nfc") {
          setNfc((value) => value + 1);
        } else if (payload.eventType === "qr") {
          setQr((value) => value + 1);
        }
      } catch {
        // Abaikan pesan yang tidak bisa dibaca; angka terakhir tetap ditampilkan.
      }
    });

    source.addEventListener("error", () => setIsConnected(false));

    return () => {
      source.close();
      setIsConnected(false);
    };
  }, [isRunning]);

  const summary = useMemo(
    () => [
      {
        label: "Kartu aktif",
        value: activeCards.toLocaleString("id-ID"),
        change: "Terhubung ke bisnis kamu",
        icon: CreditCard,
        tone: "text-[var(--md-sys-color-on-primary-container)] bg-[var(--md-sys-color-primary-container)]",
      },
      {
        label: "Tap NFC",
        value: nfc.toLocaleString("id-ID"),
        change: "Total sejak kartu aktif",
        icon: SmartphoneNfc,
        tone: "text-[var(--md-sys-color-on-primary-container)] bg-[var(--md-sys-color-primary-container)]",
      },
      {
        label: "Scan QR",
        value: qr.toLocaleString("id-ID"),
        change: "Total sejak kartu aktif",
        icon: QrCode,
        tone: "text-[var(--md-sys-color-on-secondary-container)] bg-[var(--md-sys-color-secondary-container)]",
      },
      {
        label: "Total permintaan review",
        value: (nfc + qr).toLocaleString("id-ID"),
        change: "Pelanggan yang diarahkan ke Google",
        icon: Activity,
        tone: "text-[var(--md-sys-color-on-secondary-container)] bg-[var(--md-sys-color-secondary-container)]",
      },
    ],
    [activeCards, nfc, qr],
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button
          onClick={() => setIsRunning((value) => !value)}
          aria-live="polite"
          className={cn(
            "md3-button-tonal",
            isRunning
              ? ""
              : "bg-[var(--md-sys-color-surface-container-highest)] text-muted-foreground",
          )}
        >
          {isRunning ? <Pause className="size-4" /> : <Play className="size-4" />}
          {isRunning
            ? isConnected
              ? "Pembaruan langsung aktif"
              : "Menyambung…"
            : "Pembaruan dijeda"}
        </button>
      </div>
      <CardSummaryGrid items={summary} />
      <OwnerAccessBreakdown nfc={nfc} qr={qr} />
    </div>
  );
}
