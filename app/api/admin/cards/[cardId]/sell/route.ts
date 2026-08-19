import { NextRequest, NextResponse } from "next/server";
import { adminErrorResponse, requireAdmin } from "@/lib/admin-authorization";
import { recordCardSale } from "@/lib/card-sales";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ cardId: string }>;
};

function readString(payload: Record<string, unknown>, key: string): string {
  const value = payload[key];
  return typeof value === "string" ? value : "";
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    await requireAdmin();
  } catch (error) {
    return adminErrorResponse(error);
  }

  const { cardId } = await context.params;

  let payload: Record<string, unknown>;

  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, message: "Format permintaan tidak valid." },
      { status: 400 },
    );
  }

  const result = await recordCardSale(cardId, {
    name: readString(payload, "name"),
    email: readString(payload, "email"),
    phone: readString(payload, "phone"),
  });

  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}
