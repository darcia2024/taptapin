import { and, desc, eq, gte, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { adminErrorResponse, requireAdmin } from "@/lib/admin-authorization";
import { cards, scanEvents } from "@/db/schema";
import { db } from "@/db/client";

export const runtime = "nodejs";

function parsePositiveInt(value: string | null, fallback: number, max: number) {
  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 1) {
    return fallback;
  }

  return Math.min(parsed, max);
}

function startOfLocalDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function toDateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
  } catch (error) {
    return adminErrorResponse(error);
  }

  const searchParams = request.nextUrl.searchParams;
  const days = parsePositiveInt(searchParams.get("days"), 30, 90);
  const limit = parsePositiveInt(searchParams.get("limit"), 10, 50);
  const today = startOfLocalDay(new Date());
  const periodStart = new Date(today);
  periodStart.setDate(today.getDate() - (days - 1));

  const eventJoinCondition = and(
    eq(scanEvents.cardId, cards.id),
    gte(scanEvents.createdAt, periodStart),
  );

  const nfcTaps = sql<number>`coalesce(sum(case when ${scanEvents.eventType} = 'nfc' then 1 else 0 end), 0)`;
  const qrScans = sql<number>`coalesce(sum(case when ${scanEvents.eventType} = 'qr' then 1 else 0 end), 0)`;
  const totalEvents = sql<number>`count(${scanEvents.id})`;
  const cardCount = sql<number>`count(distinct ${cards.id})`;
  const businessName = sql<string>`coalesce(${cards.businessName}, 'Belum terhubung')`;

  const cardRows = await db
    .select({
      id: cards.id,
      cardId: cards.cardId,
      businessName,
      status: cards.status,
      nfcTaps,
      qrScans,
      totalEvents,
    })
    .from(cards)
    .leftJoin(scanEvents, eventJoinCondition)
    .groupBy(cards.id)
    .orderBy(desc(totalEvents), desc(cards.createdAt))
    .limit(limit);

  const businessRows = await db
    .select({
      businessName,
      cardCount,
      nfcTaps,
      qrScans,
      totalEvents,
    })
    .from(cards)
    .leftJoin(scanEvents, eventJoinCondition)
    .groupBy(businessName)
    .orderBy(desc(totalEvents), desc(cardCount))
    .limit(limit);

  return NextResponse.json({
    data: {
      period: {
        days,
        startDate: toDateKey(periodStart),
        endDate: toDateKey(today),
      },
      cards: cardRows.map((row) => ({
        id: row.id,
        cardId: row.cardId,
        businessName: row.businessName,
        status: row.status,
        stats: {
          nfcTaps: Number(row.nfcTaps),
          qrScans: Number(row.qrScans),
          totalEvents: Number(row.totalEvents),
        },
      })),
      businesses: businessRows.map((row) => ({
        businessName: row.businessName,
        cardCount: Number(row.cardCount),
        stats: {
          nfcTaps: Number(row.nfcTaps),
          qrScans: Number(row.qrScans),
          totalEvents: Number(row.totalEvents),
        },
      })),
    },
  });
}
