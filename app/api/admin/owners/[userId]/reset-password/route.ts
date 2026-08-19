import { NextRequest, NextResponse } from "next/server";
import { adminErrorResponse, requireAdmin } from "@/lib/admin-authorization";
import { resetOwnerPassword } from "@/lib/owner-accounts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ userId: string }>;
};

export async function POST(_request: NextRequest, context: RouteContext) {
  try {
    await requireAdmin();
  } catch (error) {
    return adminErrorResponse(error);
  }

  const { userId } = await context.params;
  const result = await resetOwnerPassword(userId);

  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
