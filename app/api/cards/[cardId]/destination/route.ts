import { NextRequest, NextResponse } from "next/server";
import { buildReviewUrl, type BusinessPlace } from "@/lib/activation";
import { getCardDestination, updateCardDestination } from "@/lib/card-destination";
import { OwnerAuthError, requireOwnerCardAccess } from "@/lib/owner-authorization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{
    cardId: string;
  }>;
};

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

/** Ubah OwnerAuthError menjadi respons JSON; lempar ulang error lain. */
function ownerErrorResponse(error: unknown) {
  if (error instanceof OwnerAuthError) {
    return NextResponse.json(
      { ok: false, message: OWNER_ERROR_MESSAGES[error.status] },
      { status: error.status },
    );
  }

  throw error;
}

const OWNER_ERROR_MESSAGES: Record<401 | 403 | 404, string> = {
  401: "Masuk sebagai pemilik usaha dulu untuk mengelola kartu ini.",
  403: "Kartu ini bukan milik akun kamu.",
  404: "Kartu ini bukan milik akun kamu.",
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { cardId } = await context.params;

  try {
    await requireOwnerCardAccess(cardId.trim().toUpperCase());
  } catch (error) {
    return ownerErrorResponse(error);
  }

  const destination = await getCardDestination(cardId);

  if (!destination) {
    return NextResponse.json(
      { ok: false, message: "Kartu tidak ditemukan." },
      { status: 404 },
    );
  }

  return NextResponse.json({ ok: true, destination }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { cardId } = await context.params;

  try {
    await requireOwnerCardAccess(cardId.trim().toUpperCase());
  } catch (error) {
    return ownerErrorResponse(error);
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

  const business = parseBusiness(payload.business);

  if (!business) {
    return NextResponse.json(
      { ok: false, message: "Bisnis tujuan belum dipilih." },
      { status: 400 },
    );
  }

  const result = await updateCardDestination(cardId, business);

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, message: result.message },
      { status: result.status },
    );
  }

  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
