import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, requireAdmin } from "@/lib/admin-authorization";
import {
  type OwnerScanNotification,
  subscribeOwnerScanEvents,
} from "@/lib/scan-event-notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const encoder = new TextEncoder();

function encodeServerSentEvent(event: string, data: unknown) {
  return encoder.encode("event: " + event + "\ndata: " + JSON.stringify(data) + "\n\n");
}

/**
 * Aliran notifikasi untuk admin: setiap tap dan scan dari SEMUA kartu.
 * Berbeda dari aliran pemilik yang hanya menyaring kartu miliknya sendiri.
 */
export async function GET(request: NextRequest) {
  try {
    await requireAdmin();

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        let closed = false;

        const enqueue = (event: string, data: unknown) => {
          if (!closed) {
            controller.enqueue(encodeServerSentEvent(event, data));
          }
        };

        const sendNotification = (notification: OwnerScanNotification) => {
          enqueue("scan", {
            id: notification.id,
            eventType: notification.eventType,
            createdAt: notification.createdAt,
            cardId: notification.cardId,
            businessName: notification.businessName ?? "Belum terhubung",
          });
        };

        const unsubscribe = subscribeOwnerScanEvents(sendNotification);
        const heartbeat = setInterval(() => {
          enqueue("heartbeat", { at: new Date().toISOString() });
        }, 15000);

        const close = () => {
          if (closed) {
            return;
          }

          closed = true;
          clearInterval(heartbeat);
          unsubscribe();
          controller.close();
        };

        request.signal.addEventListener("abort", close, { once: true });
        enqueue("ready", { connectedAt: new Date().toISOString() });
      },
    });

    return new NextResponse(stream, {
      headers: {
        "Cache-Control": "no-store, no-transform",
        Connection: "keep-alive",
        "Content-Type": "text/event-stream; charset=utf-8",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    if (error instanceof AdminAuthError) {
      return NextResponse.json({ ok: false, message: error.message }, { status: error.status });
    }

    throw error;
  }
}
