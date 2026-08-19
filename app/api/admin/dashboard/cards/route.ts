import { NextRequest, NextResponse } from "next/server";
import { adminErrorResponse, requireAdmin } from "@/lib/admin-authorization";
import {
  DEFAULT_LIMIT,
  listDashboardCards,
  parseCardStatus,
  parsePositiveInt,
} from "@/lib/admin-dashboard";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
  } catch (error) {
    return adminErrorResponse(error);
  }

  const searchParams = request.nextUrl.searchParams;

  const result = await listDashboardCards({
    query: searchParams.get("q")?.trim() || undefined,
    status: parseCardStatus(searchParams.get("status")),
    page: parsePositiveInt(searchParams.get("page"), 1),
    limit: parsePositiveInt(searchParams.get("limit"), DEFAULT_LIMIT),
  });

  return NextResponse.json(result);
}
