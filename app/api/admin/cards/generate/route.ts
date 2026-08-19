import { NextRequest, NextResponse } from "next/server";
import { adminErrorResponse, requireAdmin } from "@/lib/admin-authorization";
import { generateCards } from "@/lib/card-generation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
  } catch (error) {
    return adminErrorResponse(error);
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

  const quantity = Number(payload.quantity);
  const result = await generateCards(quantity);

  return NextResponse.json(result, {
    status: result.ok ? 201 : 400,
    headers: { "Cache-Control": "no-store" },
  });
}
