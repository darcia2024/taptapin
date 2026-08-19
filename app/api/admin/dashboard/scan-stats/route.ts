import { NextRequest, NextResponse } from "next/server";
import { adminErrorResponse, requireAdmin } from "@/lib/admin-authorization";
import { getScanStats, parseDays } from "@/lib/admin-dashboard";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
  } catch (error) {
    return adminErrorResponse(error);
  }

  const days = parseDays(request.nextUrl.searchParams.get("days"));

  return NextResponse.json({ data: await getScanStats(days) });
}
