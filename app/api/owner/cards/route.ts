import { and, desc, eq, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { cards, cardStatus, scanEvents } from "@/db/schema";
import { db } from "@/db/client";
import { OwnerAuthError, requireOwnerSession } from "@/lib/owner-authorization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type CardStatus = (typeof cardStatus)[number];

function parseStatus(value: string | null): CardStatus | undefined {
  if (!value || value === "semua") {
    return undefined;
  }

  return cardStatus.includes(value as CardStatus) ? (value as CardStatus) : undefined;
}

export async function GET(request: NextRequest) {
  try {
    const session = await requireOwnerSession();
    const status = parseStatus(request.nextUrl.searchParams.get("status"));

    const whereClause = status
      ? and(eq(cards.ownerUserId, session.user.id), eq(cards.status, status))
      : eq(cards.ownerUserId, session.user.id);

    const rows = await db
      .select({
        id: cards.id,
        cardId: cards.cardId,
        status: cards.status,
        businessName: cards.businessName,
        googlePlaceId: cards.googlePlaceId,
        reviewUrl: cards.reviewUrl,
        activatedAt: cards.activatedAt,
        createdAt: cards.createdAt,
        nfcTaps: sql<number>`coalesce(sum(case when ${scanEvents.eventType} = 'nfc' then 1 else 0 end), 0)`,
        qrScans: sql<number>`coalesce(sum(case when ${scanEvents.eventType} = 'qr' then 1 else 0 end), 0)`,
      })
      .from(cards)
      .leftJoin(scanEvents, eq(scanEvents.cardId, cards.id))
      .where(whereClause)
      .groupBy(cards.id)
      .orderBy(desc(cards.createdAt));

    return NextResponse.json({
      data: rows.map((card) => ({
        id: card.id,
        cardId: card.cardId,
        status: card.status,
        businessName: card.businessName ?? "Belum terhubung",
        googlePlaceId: card.googlePlaceId,
        reviewUrl: card.reviewUrl,
        activatedAt: card.activatedAt?.toISOString() ?? null,
        createdAt: card.createdAt.toISOString(),
        stats: {
          nfcTaps: Number(card.nfcTaps),
          qrScans: Number(card.qrScans),
          totalEvents: Number(card.nfcTaps) + Number(card.qrScans),
        },
      })),
      filters: {
        status: status ?? "semua",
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
