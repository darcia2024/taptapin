import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { cards, scanEvents, scanEventType } from "@/db/schema";
import { db } from "@/db/client";
import { notifyOwnerScanEvent } from "@/lib/scan-event-notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ScanEventType = (typeof scanEventType)[number];

type RouteContext = {
  params: Promise<{
    cardId: string;
  }>;
};

function parseEventType(value: unknown): ScanEventType | null {
  return typeof value === "string" && scanEventType.includes(value as ScanEventType)
    ? (value as ScanEventType)
    : null;
}

function hashIpAddress(request: NextRequest) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const ipAddress = forwardedFor?.split(",")[0]?.trim() ?? request.headers.get("x-real-ip");

  if (!ipAddress) {
    return null;
  }

  const salt = process.env.IP_HASH_SECRET ?? process.env.BETTER_AUTH_SECRET ?? "go-review-local";

  return createHash("sha256").update(`${salt}:${ipAddress}`).digest("hex");
}

async function recordCardEvent(cardId: string, eventType: ScanEventType, request: NextRequest) {
  const [card] = await db
    .select({
      id: cards.id,
      cardId: cards.cardId,
      status: cards.status,
      businessName: cards.businessName,
      reviewUrl: cards.reviewUrl,
      ownerUserId: cards.ownerUserId,
    })
    .from(cards)
    .where(eq(cards.cardId, cardId))
    .limit(1);

  if (!card) {
    return NextResponse.json({ error: { message: "Card not found." } }, { status: 404 });
  }

  if (card.status !== "aktif" || !card.reviewUrl) {
    return NextResponse.json(
      { error: { message: "Card is not active yet." } },
      { status: 409 },
    );
  }

  const [event] = await db
    .insert(scanEvents)
    .values({
      cardId: card.id,
      eventType,
      userAgent: request.headers.get("user-agent"),
      ipHash: hashIpAddress(request),
      referer: request.headers.get("referer"),
    })
    .returning({
      id: scanEvents.id,
      createdAt: scanEvents.createdAt,
    });

  notifyOwnerScanEvent({
    id: event.id,
    eventType,
    createdAt: event.createdAt.toISOString(),
    cardId: card.cardId,
    businessName: card.businessName,
    ownerUserId: card.ownerUserId,
  });

  return NextResponse.json(
    {
      data: {
        event: {
          id: event.id,
          eventType,
          createdAt: event.createdAt.toISOString(),
        },
        card: {
          cardId: card.cardId,
          businessName: card.businessName,
          reviewUrl: card.reviewUrl,
        },
      },
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}

export async function GET(request: NextRequest, context: RouteContext) {
  const { cardId } = await context.params;
  const eventType = parseEventType(request.nextUrl.searchParams.get("type"));

  if (!eventType) {
    return NextResponse.json(
      { error: { message: "Query parameter type must be nfc or qr." } },
      { status: 400 },
    );
  }

  return recordCardEvent(cardId, eventType, request);
}

export async function POST(request: NextRequest, context: RouteContext) {
  const { cardId } = await context.params;
  const body = (await request.json().catch(() => null)) as { type?: unknown } | null;
  const eventType = parseEventType(body?.type ?? request.nextUrl.searchParams.get("type"));

  if (!eventType) {
    return NextResponse.json(
      { error: { message: "Request type must be nfc or qr." } },
      { status: 400 },
    );
  }

  return recordCardEvent(cardId, eventType, request);
}
