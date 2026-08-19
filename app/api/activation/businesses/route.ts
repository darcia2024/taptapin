import { NextRequest, NextResponse } from "next/server";
import { MIN_BUSINESS_QUERY_LENGTH } from "@/lib/activation";
import { searchBusinessPlaces } from "@/lib/business-search";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("query")?.trim() ?? "";

  if (query.length < MIN_BUSINESS_QUERY_LENGTH) {
    return NextResponse.json({ results: [], source: "none" });
  }

  const { results, source } = await searchBusinessPlaces(query);

  return NextResponse.json({ results, source });
}
