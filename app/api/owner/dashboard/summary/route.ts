import { count, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { cards, cardStatus, scanEvents, scanEventType } from "@/db/schema";
import { db } from "@/db/client";
import { OwnerAuthError, requireOwnerSession } from "@/lib/owner-authorization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await requireOwnerSession();

    const cardRows = await db
      .select({
        status: cards.status,
        total: count(cards.id),
      })
      .from(cards)
      .where(eq(cards.ownerUserId, session.user.id))
      .groupBy(cards.status);

    const cardsByStatus = cardStatus.reduce<Record<(typeof cardStatus)[number], number>>(
      (summary, status) => ({
        ...summary,
        [status]: 0,
      }),
      {} as Record<(typeof cardStatus)[number], number>,
    );

    for (const row of cardRows) {
      cardsByStatus[row.status] = row.total;
    }

    const eventRows = await db
      .select({
        eventType: scanEvents.eventType,
        total: count(scanEvents.id),
      })
      .from(scanEvents)
      .innerJoin(cards, eq(scanEvents.cardId, cards.id))
      .where(eq(cards.ownerUserId, session.user.id))
      .groupBy(scanEvents.eventType);

    const eventsByType = scanEventType.reduce<Record<(typeof scanEventType)[number], number>>(
      (summary, eventType) => ({
        ...summary,
        [eventType]: 0,
      }),
      {} as Record<(typeof scanEventType)[number], number>,
    );

    for (const row of eventRows) {
      eventsByType[row.eventType] = row.total;
    }

    const [latestEvent] = await db
      .select({
        id: scanEvents.id,
        eventType: scanEvents.eventType,
        createdAt: scanEvents.createdAt,
        cardId: cards.cardId,
        businessName: cards.businessName,
      })
      .from(scanEvents)
      .innerJoin(cards, eq(scanEvents.cardId, cards.id))
      .where(eq(cards.ownerUserId, session.user.id))
      .orderBy(desc(scanEvents.createdAt))
      .limit(1);

    return NextResponse.json({
      data: {
        owner: {
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
        },
        cards: {
          total: Object.values(cardsByStatus).reduce((total, value) => total + value, 0),
          active: cardsByStatus.aktif,
          byStatus: cardsByStatus,
        },
        events: {
          nfc: eventsByType.nfc,
          qr: eventsByType.qr,
          total: eventsByType.nfc + eventsByType.qr,
          latest: latestEvent
            ? {
                id: latestEvent.id,
                eventType: latestEvent.eventType,
                createdAt: latestEvent.createdAt.toISOString(),
                cardId: latestEvent.cardId,
                businessName: latestEvent.businessName ?? "Belum terhubung",
              }
            : null,
        },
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
