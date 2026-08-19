import { NextRequest, NextResponse } from "next/server";
import { getOwnerTrend } from "@/lib/owner-dashboard";
import { OwnerAuthError, requireOwnerSession } from "@/lib/owner-authorization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = await requireOwnerSession();
    const days = Number(request.nextUrl.searchParams.get("days")) || 7;
    const trend = await getOwnerTrend(session.user.id, days);

    return NextResponse.json(
      { data: { trend } },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof OwnerAuthError) {
      return NextResponse.json(
        { error: { message: error.message } },
        { status: error.status },
      );
    }

    throw error;
  }
}
