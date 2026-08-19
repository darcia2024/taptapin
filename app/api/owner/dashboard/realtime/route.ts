import { NextRequest, NextResponse } from "next/server";
import { OwnerAuthError, requireOwnerSession } from "@/lib/owner-authorization";
import {
  OwnerScanNotification,
  subscribeOwnerScanEvents,
} from "@/lib/scan-event-notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const encoder = new TextEncoder();

function encodeServerSentEvent(event: string, data: unknown) {
  return encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export async function GET(request: NextRequest) {
  try {
    const session = await requireOwnerSession();

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        let closed = false;

        const enqueue = (event: string, data: unknown) => {
          if (!closed) {
            controller.enqueue(encodeServerSentEvent(event, data));
          }
        };

        const sendNotification = (notification: OwnerScanNotification) => {
          if (notification.ownerUserId !== session.user.id) {
            return;
          }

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
        enqueue("ready", {
          ownerId: session.user.id,
          connectedAt: new Date().toISOString(),
        });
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
    if (error instanceof OwnerAuthError) {
      return NextResponse.json(
        {
          error: {
            message: error.message,
          },
        },
        { status: error.status },
      );
    }

    throw error;
  }
}
