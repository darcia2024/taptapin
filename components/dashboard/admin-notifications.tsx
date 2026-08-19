"use client";

import { Bell, BellOff, QrCode, SmartphoneNfc, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export type AdminNotification = {
  id: number;
  eventType: "nfc" | "qr";
  createdAt: string;
  cardId: string;
  businessName: string;
};

type AdminNotificationsProps = {
  initialNotifications: AdminNotification[];
};

const MAX_VISIBLE = 8;

function eventIcon(type: AdminNotification["eventType"]): LucideIcon {
  return type === "nfc" ? SmartphoneNfc : QrCode;
}

function formatClock(isoDate: string) {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date(isoDate));
}

/**
 * Notifikasi langsung untuk admin: setiap tap/scan dari kartu mana pun.
 * Sumbernya SSE `/api/admin/dashboard/notifications`.
 */
export function AdminNotifications({ initialNotifications }: AdminNotificationsProps) {
  const [items, setItems] = useState(initialNotifications);
  const [isConnected, setIsConnected] = useState(false);
  const [unseen, setUnseen] = useState(0);

  useEffect(() => {
    const source = new EventSource("/api/admin/dashboard/notifications");

    source.addEventListener("open", () => setIsConnected(true));
    source.addEventListener("error", () => setIsConnected(false));

    source.addEventListener("scan", (event) => {
      try {
        const payload = JSON.parse((event as MessageEvent).data) as AdminNotification;

        setItems((current) => {
          if (current.some((item) => item.id === payload.id)) {
            return current;
          }

          return [payload, ...current].slice(0, MAX_VISIBLE);
        });
        setUnseen((count) => count + 1);
      } catch {
        // Abaikan pesan yang tidak bisa dibaca.
      }
    });

    return () => {
      source.close();
      setIsConnected(false);
    };
  }, []);

  return (
    <section className="md3-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            Notifikasi kartu
            {unseen > 0 ? (
              <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-[var(--md-sys-color-primary)] px-2 py-0.5 text-xs font-semibold text-[var(--md-sys-color-on-primary)]">
                {unseen}
              </span>
            ) : null}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Aktivitas tap dan scan dari seluruh kartu
          </p>
        </div>

        <button
          type="button"
          onClick={() => setUnseen(0)}
          disabled={unseen === 0}
          aria-label="Tandai notifikasi sudah dibaca"
          className={cn(
            "md3-icon-button shrink-0",
            unseen > 0
              ? "bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]"
              : "bg-[var(--md-sys-color-surface-container-highest)] text-muted-foreground",
          )}
        >
          {unseen > 0 ? <Bell className="size-4" /> : <BellOff className="size-4" />}
        </button>
      </div>

      <p
        aria-live="polite"
        className="mt-3 text-xs font-semibold text-[var(--md-sys-color-primary)]"
      >
        {isConnected ? "Terhubung langsung" : "Menyambung…"}
      </p>

      <div className="mt-4 space-y-3">
        {items.length === 0 ? (
          <p className="rounded-[20px] border border-dashed border-[var(--md-sys-color-outline-variant)] px-3 py-6 text-center text-xs text-muted-foreground">
            Belum ada aktivitas kartu.
          </p>
        ) : (
          items.map((item) => {
            const Icon = eventIcon(item.eventType);

            return (
              <Link
                key={item.id}
                href={"/kartu/" + item.cardId.toLowerCase()}
                className="md3-state-layer flex items-center gap-3 rounded-[18px] p-2"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-[18px] bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {item.eventType === "nfc" ? "Tap NFC" : "Scan QR"} · {item.cardId}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {item.businessName}
                  </span>
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {formatClock(item.createdAt)}
                </span>
              </Link>
            );
          })
        )}
      </div>
    </section>
  );
}
