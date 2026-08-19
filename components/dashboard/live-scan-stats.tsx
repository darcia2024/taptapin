"use client";

import { Activity, Pause, Play, QrCode, SmartphoneNfc, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

export type LiveEvent = {
  id: number;
  time: string;
  label: string;
  business: string;
  type: "nfc" | "qr";
};

type LiveScanStatsProps = {
  initialNfc: number;
  initialQr: number;
  initialEvents: LiveEvent[];
};

type LiveResponse = {
  data?: {
    totals?: { nfc?: number; qr?: number };
    latestEvents?: {
      id: number;
      eventType: "nfc" | "qr";
      createdAt: string;
      cardId: string | null;
      businessName: string;
    }[];
  };
};

const POLL_INTERVAL_MS = 5000;
const MAX_EVENTS = 5;

function eventIcon(type: LiveEvent["type"]): LucideIcon {
  return type === "nfc" ? SmartphoneNfc : QrCode;
}

function formatClock(date: Date, withSeconds = false) {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: withSeconds ? "2-digit" : undefined,
    hour12: false,
  }).format(date);
}

export function LiveScanStats({ initialNfc, initialQr, initialEvents }: LiveScanStatsProps) {
  const [nfc, setNfc] = useState(initialNfc);
  const [qr, setQr] = useState(initialQr);
  const [events, setEvents] = useState(initialEvents);
  const [isRunning, setIsRunning] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  useEffect(() => {
    if (!isRunning) {
      return;
    }

    let ignore = false;

    async function pull() {
      try {
        const response = await fetch(
          "/api/admin/dashboard/live-scan-stats?limit=" + MAX_EVENTS,
          { cache: "no-store" },
        );

        if (!response.ok) {
          return;
        }

        const payload = (await response.json()) as LiveResponse;

        if (ignore || !payload.data) {
          return;
        }

        setNfc(payload.data.totals?.nfc ?? 0);
        setQr(payload.data.totals?.qr ?? 0);
        setEvents(
          (payload.data.latestEvents ?? []).map((event) => ({
            id: event.id,
            time: formatClock(new Date(event.createdAt)),
            label: event.eventType === "nfc" ? "Tap NFC" : "Scan QR",
            business: event.businessName,
            type: event.eventType,
          })),
        );
        setLastUpdated(formatClock(new Date(), true));
      } catch {
        // Dashboard tetap menampilkan angka terakhir kalau satu polling gagal.
      }
    }

    void pull();
    const interval = window.setInterval(pull, POLL_INTERVAL_MS);

    return () => {
      ignore = true;
      window.clearInterval(interval);
    };
  }, [isRunning]);

  const total = nfc + qr;
  const nfcShare = useMemo(
    () => (total === 0 ? 0 : Math.round((nfc / total) * 100)),
    [nfc, total],
  );

  return (
    <section className="md3-card p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Statistik live</h2>
          <p className="mt-1 text-sm text-muted-foreground">Tap dan scan 24 jam terakhir</p>
        </div>
        <button
          onClick={() => setIsRunning((value) => !value)}
          className={cn(
            "md3-icon-button",
            isRunning
              ? "bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]"
              : "bg-[var(--md-sys-color-surface-container-highest)] text-muted-foreground",
          )}
          aria-label={isRunning ? "Jeda pembaruan otomatis" : "Jalankan pembaruan otomatis"}
        >
          {isRunning ? <Pause className="size-4" /> : <Play className="size-4" />}
        </button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-[20px] bg-[var(--md-sys-color-surface-container)] p-4">
          <p className="text-xs text-muted-foreground">NFC tap</p>
          <p className="mt-1 text-2xl font-semibold">{nfc.toLocaleString("id-ID")}</p>
        </div>
        <div className="rounded-[20px] bg-[var(--md-sys-color-surface-container)] p-4">
          <p className="text-xs text-muted-foreground">QR scan</p>
          <p className="mt-1 text-2xl font-semibold">{qr.toLocaleString("id-ID")}</p>
        </div>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>NFC share</span>
          <span>{nfcShare}%</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-[var(--md-sys-color-primary)] transition-all duration-500"
            style={{ width: `${nfcShare}%` }}
          />
        </div>
      </div>

      <div
        className="mt-4 flex items-center gap-2 text-xs font-semibold text-[var(--md-sys-color-primary)]"
        aria-live="polite"
      >
        <Activity className="size-3.5" />
        <span>
          {isRunning
            ? lastUpdated
              ? "Diperbarui " + lastUpdated
              : "Memuat data terbaru…"
            : "Pembaruan dijeda"}
        </span>
      </div>

      <div className="mt-4 space-y-3">
        {events.length === 0 ? (
          <p className="rounded-[20px] border border-dashed border-[var(--md-sys-color-outline-variant)] px-3 py-6 text-center text-xs text-muted-foreground">
            Belum ada tap atau scan yang tercatat.
          </p>
        ) : (
          events.map((event) => {
            const Icon = eventIcon(event.type);

            return (
              <div key={event.id} className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-[18px] bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]">
                  <Icon className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{event.label}</p>
                  <p className="truncate text-xs text-muted-foreground">{event.business}</p>
                </div>
                <span className="text-xs text-muted-foreground">{event.time}</span>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
