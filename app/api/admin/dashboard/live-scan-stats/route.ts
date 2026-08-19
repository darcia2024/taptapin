import { count, desc, eq, gte } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { adminErrorResponse, requireAdmin } from "@/lib/admin-authorization";
import { cards, scanEventType, scanEvents } from "@/db/schema";
import { db } from "@/db/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function parseLimit(value: string | null) {
  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 1) {
    return 5;
  }

  return Math.min(parsed, 25);
}

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
  } catch (error) {
    return adminErrorResponse(error);
  }

  const limit = parseLimit(request.nextUrl.searchParams.get("limit"));
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const totalsRows = await db
    .select({
      eventType: scanEvents.eventType,
      total: count(scanEvents.id),
    })
    .from(scanEvents)
    .where(gte(scanEvents.createdAt, since))
    .groupBy(scanEvents.eventType);

  const totals = scanEventType.reduce<Record<(typeof scanEventType)[number], number>>(
    (summary, eventType) => ({
      ...summary,
      [eventType]: 0,
    }),
    {} as Record<(typeof scanEventType)[number], number>,
  );

  for (const row of totalsRows) {
    totals[row.eventType] = row.total;
  }

  const latestEvents = await db
    .select({
      id: scanEvents.id,
      eventType: scanEvents.eventType,
      createdAt: scanEvents.createdAt,
      cardId: cards.cardId,
      businessName: cards.businessName,
    })
    .from(scanEvents)
    .leftJoin(cards, eq(scanEvents.cardId, cards.id))
    .orderBy(desc(scanEvents.createdAt))
    .limit(limit);

  return NextResponse.json(
    {
      data: {
        window: "24h",
        totals: {
          nfc: totals.nfc,
          qr: totals.qr,
          all: totals.nfc + totals.qr,
        },
        latestEvents: latestEvents.map((event) => ({
          id: event.id,
          eventType: event.eventType,
          createdAt: event.createdAt.toISOString(),
          cardId: event.cardId,
          businessName: event.businessName ?? "Belum terhubung",
        })),
        latestEventId: latestEvents[0]?.id ?? null,
        generatedAt: new Date().toISOString(),
      },
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
