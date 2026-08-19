import { NextRequest, NextResponse } from "next/server";
import { adminErrorResponse, requireAdmin } from "@/lib/admin-authorization";
import { createOwnerAccount, listOwnerAccounts } from "@/lib/owner-accounts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function readString(payload: Record<string, unknown>, key: string): string {
  const value = payload[key];
  return typeof value === "string" ? value : "";
}

export async function GET() {
  try {
    await requireAdmin();
  } catch (error) {
    return adminErrorResponse(error);
  }

  return NextResponse.json(
    { ok: true, owners: await listOwnerAccounts() },
    { headers: { "Cache-Control": "no-store" } },
  );
}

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

  const result = await createOwnerAccount(
    readString(payload, "name"),
    readString(payload, "email"),
  );

  return NextResponse.json(result, { status: result.ok ? 201 : 400 });
}
