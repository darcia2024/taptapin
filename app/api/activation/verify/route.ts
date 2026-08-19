import { NextRequest, NextResponse } from "next/server";
import { verifyActivationCredentials } from "@/lib/activation-server";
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
  let payload: Record<string, unknown>;

  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, reason: "request-failed", message: "Format permintaan tidak valid." },
      { status: 400 },
    );
  }

  const cardId = readString(payload, "cardId");
  const activationCode = readString(payload, "activationCode");

  const ipHash = hashRequestIp(request);
  const verdict = checkActivationAttempt(cardId, ipHash);

  if (!verdict.allowed) {
    return NextResponse.json(
      { ok: false, reason: "request-failed", message: RATE_LIMIT_MESSAGE },
      { status: 429, headers: { "Retry-After": String(verdict.retryAfterSeconds) } },
    );
  }

  const result = await verifyActivationCredentials(cardId, activationCode);

  if (result.ok) {
    clearActivationFailures(cardId);
  } else if (result.reason === "not-found") {
    recordActivationFailure(cardId, ipHash);
  }

  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}
