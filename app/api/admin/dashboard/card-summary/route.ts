import { NextResponse } from "next/server";
import { adminErrorResponse, requireAdmin } from "@/lib/admin-authorization";
import { getCardSummary } from "@/lib/admin-dashboard";

export const runtime = "nodejs";

export async function GET() {
  try {
    await requireAdmin();
  } catch (error) {
    return adminErrorResponse(error);
  }

  return NextResponse.json({ data: await getCardSummary() });
}
