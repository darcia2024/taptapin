import { NextResponse } from "next/server";
import { getOwnerSession } from "@/lib/owner-authorization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getOwnerSession();

  if (!session) {
    return NextResponse.json(
      {
        data: null,
        error: {
          message: "Owner session is required.",
        },
      },
      { status: 401 },
    );
  }

  return NextResponse.json({
    data: {
      owner: {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
      },
      session: {
        id: session.session.id,
        expiresAt: session.session.expiresAt.toISOString(),
      },
    },
  });
}
