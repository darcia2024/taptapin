import { eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { cards, scanEvents } from "@/db/schema";
import { db } from "@/db/client";
import { OwnerAuthError, requireOwnerSession } from "@/lib/owner-authorization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await requireOwnerSession();

    const nfcTaps = sql<number>`coalesce(sum(case when ${scanEvents.eventType} = 'nfc' then 1 else 0 end), 0)`;
    const qrScans = sql<number>`coalesce(sum(case when ${scanEvents.eventType} = 'qr' then 1 else 0 end), 0)`;
    const totalEvents = sql<number>`count(${scanEvents.id})`;

    const cardRows = await db
      .select({
        id: cards.id,
        cardId: cards.cardId,
        status: cards.status,
        businessName: cards.businessName,
        googlePlaceId: cards.googlePlaceId,
        reviewUrl: cards.reviewUrl,
        activatedAt: cards.activatedAt,
        nfcTaps,
        qrScans,
        totalEvents,
      })
      .from(cards)
      .leftJoin(scanEvents, eq(scanEvents.cardId, cards.id))
      .where(eq(cards.ownerUserId, session.user.id))
      .groupBy(cards.id);

    const totals = cardRows.reduce(
      (summary, card) => ({
        nfc: summary.nfc + Number(card.nfcTaps),
        qr: summary.qr + Number(card.qrScans),
        all: summary.all + Number(card.totalEvents),
        activeCards: summary.activeCards + (card.status === "aktif" ? 1 : 0),
      }),
      { nfc: 0, qr: 0, all: 0, activeCards: 0 },
    );

    return NextResponse.json({
      data: {
        owner: {
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
        },
        summary: {
          cardCount: cardRows.length,
          activeCards: totals.activeCards,
          nfcTaps: totals.nfc,
          qrScans: totals.qr,
          totalEvents: totals.all,
        },
        cards: cardRows.map((card) => ({
          id: card.id,
          cardId: card.cardId,
          status: card.status,
          businessName: card.businessName ?? "Belum terhubung",
          googlePlaceId: card.googlePlaceId,
          reviewUrl: card.reviewUrl,
          activatedAt: card.activatedAt?.toISOString() ?? null,
          stats: {
            nfcTaps: Number(card.nfcTaps),
            qrScans: Number(card.qrScans),
            totalEvents: Number(card.totalEvents),
          },
        })),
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
