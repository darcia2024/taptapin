/**
 * Query dashboard pemilik usaha — semuanya dibatasi pada kartu milik satu pemilik.
 */

import { and, count, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { cards, scanEventType, scanEvents } from "@/db/schema";
import type { ActivationCardStatus } from "@/lib/activation";

export type OwnerCardRow = {
  cardId: string;
  status: ActivationCardStatus;
  businessName: string | null;
  reviewUrl: string | null;
  activatedAt: string | null;
  lastEventAt: string | null;
  nfcTaps: number;
  qrScans: number;
};

export type OwnerDashboardData = {
  summary: {
    cardCount: number;
    activeCards: number;
    nfcTaps: number;
    qrScans: number;
    totalEvents: number;
  };
  cards: OwnerCardRow[];
  trend: { date: string; nfc: number; qr: number }[];
  primaryBusinessName: string | null;
};

function startOfLocalDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function toDateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export async function getOwnerTrend(ownerUserId: string, requestedDays: number) {
  const days = Math.min(Math.max(Math.trunc(requestedDays) || 7, 1), 90);
  const today = startOfLocalDay(new Date());
  const periodStart = new Date(today);
  periodStart.setDate(today.getDate() - (days - 1));

  const rows = await db
    .select({
      date: sql<string>`date(${scanEvents.createdAt}, 'unixepoch', 'localtime')`,
      eventType: scanEvents.eventType,
      total: count(scanEvents.id),
    })
    .from(scanEvents)
    .innerJoin(cards, eq(scanEvents.cardId, cards.id))
    .where(and(eq(cards.ownerUserId, ownerUserId), gte(scanEvents.createdAt, periodStart)))
    .groupBy(sql`date(${scanEvents.createdAt}, 'unixepoch', 'localtime')`, scanEvents.eventType);

  const trendByDate = new Map<string, { date: string; nfc: number; qr: number }>();

  for (let index = 0; index < days; index += 1) {
    const date = new Date(periodStart);
    date.setDate(periodStart.getDate() + index);
    const dateKey = toDateKey(date);
    trendByDate.set(dateKey, { date: dateKey, nfc: 0, qr: 0 });
  }

  for (const row of rows) {
    const point = trendByDate.get(row.date);

    if (point && scanEventType.includes(row.eventType)) {
      point[row.eventType] = row.total;
    }
  }

  return Array.from(trendByDate.values());
}

export async function getOwnerDashboardData(
  ownerUserId: string,
  trendDays = 7,
): Promise<OwnerDashboardData> {
  const nfcTaps = sql<number>`coalesce(sum(case when ${scanEvents.eventType} = 'nfc' then 1 else 0 end), 0)`;
  const qrScans = sql<number>`coalesce(sum(case when ${scanEvents.eventType} = 'qr' then 1 else 0 end), 0)`;
  const lastEventAt = sql<number | null>`max(${scanEvents.createdAt})`;

  const rows = await db
    .select({
      cardId: cards.cardId,
      status: cards.status,
      businessName: cards.businessName,
      reviewUrl: cards.reviewUrl,
      activatedAt: cards.activatedAt,
      nfcTaps,
      qrScans,
      lastEventAt,
    })
    .from(cards)
    .leftJoin(scanEvents, eq(scanEvents.cardId, cards.id))
    .where(eq(cards.ownerUserId, ownerUserId))
    .groupBy(cards.id)
    .orderBy(desc(cards.activatedAt));

  const ownerCards: OwnerCardRow[] = rows.map((row) => ({
    cardId: row.cardId,
    status: row.status,
    businessName: row.businessName,
    reviewUrl: row.reviewUrl,
    activatedAt: row.activatedAt?.toISOString() ?? null,
    lastEventAt: row.lastEventAt ? new Date(Number(row.lastEventAt) * 1000).toISOString() : null,
    nfcTaps: Number(row.nfcTaps),
    qrScans: Number(row.qrScans),
  }));

  const summary = ownerCards.reduce(
    (totals, card) => ({
      cardCount: totals.cardCount + 1,
      activeCards: totals.activeCards + (card.status === "aktif" ? 1 : 0),
      nfcTaps: totals.nfcTaps + card.nfcTaps,
      qrScans: totals.qrScans + card.qrScans,
      totalEvents: totals.totalEvents + card.nfcTaps + card.qrScans,
    }),
    { cardCount: 0, activeCards: 0, nfcTaps: 0, qrScans: 0, totalEvents: 0 },
  );

  const activeCard = ownerCards.find((card) => card.status === "aktif");

  return {
    summary,
    cards: ownerCards,
    trend: await getOwnerTrend(ownerUserId, trendDays),
    primaryBusinessName: activeCard?.businessName ?? null,
  };
}
