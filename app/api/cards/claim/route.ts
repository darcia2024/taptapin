import { NextRequest, NextResponse } from "next/server";
import { claimCard } from "@/lib/card-claim";
import { OwnerAuthError, requireOwnerSession } from "@/lib/owner-authorization";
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

export async function POST(request: NextRequest) {
  let ownerUserId: string;

  try {
    const session = await requireOwnerSession();
    ownerUserId = session.user.id;
  } catch (error) {
    if (error instanceof OwnerAuthError) {
      return NextResponse.json(
        { ok: false, message: "Masuk ke akun pemilik usaha dulu untuk mengklaim kartu." },
        { status: 401 },
      );
    }

    throw error;
  }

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
  const ipHash = hashRequestIp(request);
  const verdict = checkActivationAttempt(cardId, ipHash);

  if (!verdict.allowed) {
    return NextResponse.json(
      { ok: false, message: RATE_LIMIT_MESSAGE },
      { status: 429, headers: { "Retry-After": String(verdict.retryAfterSeconds) } },
    );
  }

  const result = await claimCard(cardId, readString(payload, "activationCode"), ownerUserId);

  if (result.ok) {
    clearActivationFailures(cardId);
  } else {
    recordActivationFailure(cardId, ipHash);
  }

  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}
