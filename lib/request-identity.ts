import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";

/**
 * Sidik jari IP untuk pembatas percobaan.
 * IP asli tidak pernah disimpan — hanya hash bergaram, sama seperti scan_events.
 */
export function hashRequestIp(request: NextRequest): string | null {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const ipAddress = forwardedFor?.split(",")[0]?.trim() ?? request.headers.get("x-real-ip");

  if (!ipAddress) {
    return null;
  }

  const salt =
    process.env.IP_HASH_SECRET ?? process.env.BETTER_AUTH_SECRET ?? "go-review-local";

  return createHash("sha256").update(salt + ":" + ipAddress).digest("hex");
}
