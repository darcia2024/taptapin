import { EventEmitter } from "node:events";
import { scanEventType } from "@/db/schema";

export type OwnerScanNotification = {
  id: number;
  eventType: (typeof scanEventType)[number];
  createdAt: string;
  cardId: string;
  businessName: string | null;
  ownerUserId: string | null;
};

/**
 * Emitter disimpan di `globalThis`, bukan sebagai variabel modul biasa.
 *
 * Next.js dev bisa memuat modul yang sama beberapa kali (HMR, dan bundel route
 * yang berbeda). Kalau emitter-nya ikut modul, route pencatat event menyiarkan
 * ke emitter yang berbeda dari yang didengar route SSE — notifikasi tidak
 * pernah sampai. Mengikatnya ke globalThis membuatnya satu untuk seluruh proses.
 */
const globalForScanEvents = globalThis as typeof globalThis & {
  __goReviewScanEmitter?: EventEmitter;
};

const scanEventEmitter =
  globalForScanEvents.__goReviewScanEmitter ?? new EventEmitter();

scanEventEmitter.setMaxListeners(100);
globalForScanEvents.__goReviewScanEmitter = scanEventEmitter;

export function notifyOwnerScanEvent(notification: OwnerScanNotification) {
  scanEventEmitter.emit("owner-scan-event", notification);
}

export function subscribeOwnerScanEvents(
  listener: (notification: OwnerScanNotification) => void,
) {
  scanEventEmitter.on("owner-scan-event", listener);

  return () => {
    scanEventEmitter.off("owner-scan-event", listener);
  };
}
