/**
 * Query dashboard admin.
 *
 * Dipakai bersama oleh route `/api/admin/dashboard/*` dan halaman dashboard
 * (server component), supaya angka di layar dan angka di API berasal dari satu
 * sumber yang sama.
 */

import { and, count, desc, eq, gte, like, or, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { cardStatus, cards, customers, scanEventType, scanEvents } from "@/db/schema";

export type CardStatus = (typeof cardStatus)[number];
export type ScanEventType = (typeof scanEventType)[number];

export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 100;

export function parsePositiveInt(value: string | null, fallback: number) {
  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 1) {
    return fallback;
  }

  return parsed;
}

export function parseCardStatus(value: string | null): CardStatus | undefined {
  if (!value || value === "semua") {
    return undefined;
  }

  return cardStatus.includes(value as CardStatus) ? (value as CardStatus) : undefined;
}

export function parseDays(value: string | null) {
  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 1) {
    return 7;
  }

  return Math.min(parsed, 90);
}

/* ------------------------------------------------------------------ */
/* Ringkasan kartu                                                      */
/* ------------------------------------------------------------------ */

export async function getCardSummary() {
  const rows = await db
    .select({
      status: cards.status,
      total: count(cards.id),
    })
    .from(cards)
    .groupBy(cards.status);

  const byStatus = cardStatus.reduce<Record<CardStatus, number>>(
    (summary, status) => ({
      ...summary,
      [status]: 0,
    }),
    {} as Record<CardStatus, number>,
  );

  for (const row of rows) {
    byStatus[row.status] = row.total;
  }

  const totalCards = Object.values(byStatus).reduce((total, value) => total + value, 0);

  return {
    totalCards,
    soldCards: byStatus.terjual + byStatus.aktif + byStatus.nonaktif,
    inactiveCards: byStatus.netral + byStatus.terjual,
    activeCards: byStatus.aktif,
    byStatus,
    generatedAt: new Date().toISOString(),
  };
}

/* ------------------------------------------------------------------ */
/* Daftar kartu                                                         */
/* ------------------------------------------------------------------ */

export type ListCardsOptions = {
  query?: string;
  status?: CardStatus;
  page?: number;
  limit?: number;
};

export async function listDashboardCards({
  query,
  status,
  page = 1,
  limit = DEFAULT_LIMIT,
}: ListCardsOptions = {}) {
  const safeLimit = Math.min(limit, MAX_LIMIT);
  const offset = (page - 1) * safeLimit;

  const conditions = [
    status ? eq(cards.status, status) : undefined,
    query
      ? or(
          like(cards.cardId, `%${query}%`),
          like(cards.businessName, `%${query}%`),
          like(customers.name, `%${query}%`),
          like(customers.email, `%${query}%`),
          like(customers.phone, `%${query}%`),
        )
      : undefined,
  ].filter(Boolean);

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [totalRow] = await db
    .select({ total: count(cards.id) })
    .from(cards)
    .leftJoin(customers, eq(customers.cardId, cards.id))
    .where(whereClause);

  const rows = await db
    .select({
      id: cards.id,
      cardId: cards.cardId,
      businessName: cards.businessName,
      status: cards.status,
      activatedAt: cards.activatedAt,
      createdAt: cards.createdAt,
      customerName: customers.name,
      customerEmail: customers.email,
      customerPhone: customers.phone,
      nfcTaps: sql<number>`coalesce(sum(case when ${scanEvents.eventType} = 'nfc' then 1 else 0 end), 0)`,
      qrScans: sql<number>`coalesce(sum(case when ${scanEvents.eventType} = 'qr' then 1 else 0 end), 0)`,
    })
    .from(cards)
    .leftJoin(customers, eq(customers.cardId, cards.id))
    .leftJoin(scanEvents, eq(scanEvents.cardId, cards.id))
    .where(whereClause)
    .groupBy(cards.id, customers.id)
    .orderBy(desc(cards.createdAt))
    .limit(safeLimit)
    .offset(offset);

  const total = totalRow?.total ?? 0;

  return {
    data: rows.map((row) => ({
      id: row.id,
      cardId: row.cardId,
      businessName: row.businessName ?? "Belum terhubung",
      status: row.status,
      activatedAt: row.activatedAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
      customer: row.customerName
        ? {
            name: row.customerName,
            email: row.customerEmail,
            phone: row.customerPhone,
          }
        : null,
      stats: {
        nfcTaps: Number(row.nfcTaps),
        qrScans: Number(row.qrScans),
      },
    })),
    pagination: {
      page,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
    filters: {
      q: query ?? null,
      status: status ?? ("semua" as const),
    },
  };
}

/* ------------------------------------------------------------------ */
/* Data pelanggan                                                       */
/* ------------------------------------------------------------------ */

export type ListCustomersOptions = {
  query?: string;
  page?: number;
  limit?: number;
};

export async function listDashboardCustomers({
  query,
  page = 1,
  limit = DEFAULT_LIMIT,
}: ListCustomersOptions = {}) {
  const safeLimit = Math.min(limit, MAX_LIMIT);
  const offset = (page - 1) * safeLimit;

  const whereClause = query
    ? or(
        like(customers.name, `%${query}%`),
        like(customers.email, `%${query}%`),
        like(customers.phone, `%${query}%`),
        like(cards.cardId, `%${query}%`),
        like(cards.businessName, `%${query}%`),
      )
    : undefined;

  const [totalRow] = await db
    .select({ total: count(customers.id) })
    .from(customers)
    .leftJoin(cards, eq(customers.cardId, cards.id))
    .where(whereClause);

  const rows = await db
    .select({
      id: customers.id,
      name: customers.name,
      email: customers.email,
      phone: customers.phone,
      purchasedAt: customers.purchasedAt,
      cardId: cards.cardId,
      cardStatus: cards.status,
      businessName: cards.businessName,
    })
    .from(customers)
    .leftJoin(cards, eq(customers.cardId, cards.id))
    .where(whereClause)
    .orderBy(desc(customers.purchasedAt))
    .limit(safeLimit)
    .offset(offset);

  const total = totalRow?.total ?? 0;

  return {
    data: rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      purchasedAt: row.purchasedAt.toISOString(),
      card: {
        cardId: row.cardId,
        status: row.cardStatus,
        businessName: row.businessName ?? "Belum terhubung",
      },
    })),
    pagination: {
      page,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
    filters: {
      q: query ?? null,
    },
  };
}

/* ------------------------------------------------------------------ */
/* Statistik tap/scan                                                   */
/* ------------------------------------------------------------------ */

function startOfLocalDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function toDateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export async function getScanStats(days = 7) {
  const today = startOfLocalDay(new Date());
  const periodStart = new Date(today);
  periodStart.setDate(today.getDate() - (days - 1));

  const totalsRows = await db
    .select({
      eventType: scanEvents.eventType,
      total: count(scanEvents.id),
    })
    .from(scanEvents)
    .where(gte(scanEvents.createdAt, periodStart))
    .groupBy(scanEvents.eventType);

  const totals = scanEventType.reduce<Record<ScanEventType, number>>(
    (summary, eventType) => ({
      ...summary,
      [eventType]: 0,
    }),
    {} as Record<ScanEventType, number>,
  );

  for (const row of totalsRows) {
    totals[row.eventType] = row.total;
  }

  const trendRows = await db
    .select({
      date: sql<string>`date(${scanEvents.createdAt}, 'unixepoch', 'localtime')`,
      eventType: scanEvents.eventType,
      total: count(scanEvents.id),
    })
    .from(scanEvents)
    .where(gte(scanEvents.createdAt, periodStart))
    .groupBy(sql`date(${scanEvents.createdAt}, 'unixepoch', 'localtime')`, scanEvents.eventType)
    .orderBy(desc(sql`date(${scanEvents.createdAt}, 'unixepoch', 'localtime')`));

  const trendByDate = new Map<string, { date: string; nfc: number; qr: number }>();

  for (let index = 0; index < days; index += 1) {
    const date = new Date(periodStart);
    date.setDate(periodStart.getDate() + index);
    const dateKey = toDateKey(date);
    trendByDate.set(dateKey, { date: dateKey, nfc: 0, qr: 0 });
  }

  for (const row of trendRows) {
    const trendPoint = trendByDate.get(row.date);

    if (trendPoint) {
      trendPoint[row.eventType] = row.total;
    }
  }

  const [latestEvent] = await db
    .select({
      id: scanEvents.id,
      eventType: scanEvents.eventType,
      createdAt: scanEvents.createdAt,
    })
    .from(scanEvents)
    .orderBy(desc(scanEvents.createdAt))
    .limit(1);

  return {
    period: {
      days,
      startDate: toDateKey(periodStart),
      endDate: toDateKey(today),
    },
    totals: {
      nfc: totals.nfc,
      qr: totals.qr,
      all: totals.nfc + totals.qr,
    },
    trend: Array.from(trendByDate.values()),
    latestEvent: latestEvent
      ? {
          id: latestEvent.id,
          eventType: latestEvent.eventType,
          createdAt: latestEvent.createdAt.toISOString(),
        }
      : null,
  };
}

/* ------------------------------------------------------------------ */
/* Notifikasi aktivitas kartu                                           */
/* ------------------------------------------------------------------ */

export type CardActivityItem = {
  id: number;
  eventType: ScanEventType;
  createdAt: string;
  cardId: string;
  businessName: string;
};

/** Event tap/scan terbaru dari seluruh kartu, untuk isi awal panel notifikasi. */
export async function listRecentCardActivity(limit = 8): Promise<CardActivityItem[]> {
  const rows = await db
    .select({
      id: scanEvents.id,
      eventType: scanEvents.eventType,
      createdAt: scanEvents.createdAt,
      cardId: cards.cardId,
      businessName: cards.businessName,
    })
    .from(scanEvents)
    .innerJoin(cards, eq(scanEvents.cardId, cards.id))
    .orderBy(desc(scanEvents.createdAt))
    .limit(limit);

  return rows.map((row) => ({
    id: row.id,
    eventType: row.eventType,
    createdAt: row.createdAt.toISOString(),
    cardId: row.cardId,
    businessName: row.businessName ?? "Belum terhubung",
  }));
}
