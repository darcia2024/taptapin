import { NextRequest, NextResponse } from "next/server";
import { buildReviewUrl, type BusinessPlace } from "@/lib/activation";
import { activateCardForBusiness } from "@/lib/activation-server";
import { getOwnerSession } from "@/lib/owner-authorization";
import {
  RATE_LIMIT_MESSAGE,
  checkActivationAttempt,
  clearActivationFailures,
  recordActivationFailure,
} from "@/lib/rate-limit";
import { hashRequestIp } from "@/lib/request-identity";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function readString(payload: Record<string, unknown>, key: string): string {
  const value = payload[key];
  return typeof value === "string" ? value.trim() : "";
}

function parseBusiness(value: unknown): BusinessPlace | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const raw = value as Record<string, unknown>;
  const placeId = readString(raw, "placeId");
  const name = readString(raw, "name");

  if (!placeId || !name) {
    return null;
  }

  return {
    placeId,
    name,
    address: readString(raw, "address"),
    category: readString(raw, "category"),
    rating: typeof raw.rating === "number" ? raw.rating : null,
    reviewCount: typeof raw.reviewCount === "number" ? raw.reviewCount : null,
    reviewUrl: readString(raw, "reviewUrl") || buildReviewUrl(placeId),
  };
}

export async function POST(request: NextRequest) {
  let payload: Record<string, unknown>;

  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, message: "Format permintaan tidak valid." },
      { status: 400 },
    );
  }

  const cardId = readString(payload, "cardId");
  const activationCode = readString(payload, "activationCode");
  const business = parseBusiness(payload.business);

  if (!business) {
    return NextResponse.json(
      { ok: false, message: "Bisnis tujuan belum dipilih." },
      { status: 400 },
    );
  }

  const ipHash = hashRequestIp(request);
  const verdict = checkActivationAttempt(cardId, ipHash);

  if (!verdict.allowed) {
    return NextResponse.json(
      { ok: false, message: RATE_LIMIT_MESSAGE },
      { status: 429, headers: { "Retry-After": String(verdict.retryAfterSeconds) } },
    );
  }

  const session = await getOwnerSession();
  const result = await activateCardForBusiness(
    cardId,
    activationCode,
    business,
    session?.user.id ?? null,
  );

  if (result.ok) {
    clearActivationFailures(cardId);
  } else {
    recordActivationFailure(cardId, ipHash);
  }

  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}
