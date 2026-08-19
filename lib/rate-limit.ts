/**
 * Pembatas percobaan untuk endpoint yang memeriksa Kode Aktivasi.
 *
 * Kode aktivasi hanya 6 digit dan Card ID tercetak di kartu, jadi tanpa
 * pembatas ini seluruh kemungkinan kode bisa ditebak paksa lewat API.
 *
 * Catatan: penyimpanannya di memori proses. Cukup untuk satu instance, tapi
 * kalau nanti dijalankan multi-instance (mis. beberapa serverless region),
 * hitungannya tidak dibagi — saat itu perlu dipindah ke Redis atau sejenisnya.
 */

type Bucket = {
  failures: number;
  windowStartedAt: number;
  blockedUntil: number;
};

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES_PER_CARD = 5;
const MAX_FAILURES_PER_IP = 20;
const BLOCK_MS = 15 * 60 * 1000;
const MAX_TRACKED_KEYS = 10_000;

const buckets = new Map<string, Bucket>();

function pruneIfCrowded(now: number) {
  if (buckets.size < MAX_TRACKED_KEYS) {
    return;
  }

  for (const [key, bucket] of buckets) {
    if (bucket.blockedUntil < now && now - bucket.windowStartedAt > WINDOW_MS) {
      buckets.delete(key);
    }
  }
}

export type RateLimitVerdict =
  | { allowed: true }
  | { allowed: false; retryAfterSeconds: number };

function checkKey(key: string, limit: number, now: number): RateLimitVerdict {
  const bucket = buckets.get(key);

  if (!bucket) {
    return { allowed: true };
  }

  if (bucket.blockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((bucket.blockedUntil - now) / 1000),
    };
  }

  if (now - bucket.windowStartedAt > WINDOW_MS) {
    buckets.delete(key);
    return { allowed: true };
  }

  if (bucket.failures >= limit) {
    bucket.blockedUntil = now + BLOCK_MS;
    return { allowed: false, retryAfterSeconds: Math.ceil(BLOCK_MS / 1000) };
  }

  return { allowed: true };
}

/** Panggil SEBELUM memeriksa kode. */
export function checkActivationAttempt(
  cardId: string,
  ipHash: string | null,
  now = Date.now(),
): RateLimitVerdict {
  pruneIfCrowded(now);

  const cardVerdict = checkKey("card:" + cardId.toUpperCase(), MAX_FAILURES_PER_CARD, now);

  if (!cardVerdict.allowed) {
    return cardVerdict;
  }

  if (!ipHash) {
    return { allowed: true };
  }

  return checkKey("ip:" + ipHash, MAX_FAILURES_PER_IP, now);
}

/** Panggil HANYA saat kode salah. Percobaan yang benar tidak dihitung. */
export function recordActivationFailure(
  cardId: string,
  ipHash: string | null,
  now = Date.now(),
): void {
  const keys = ["card:" + cardId.toUpperCase()];

  if (ipHash) {
    keys.push("ip:" + ipHash);
  }

  for (const key of keys) {
    const bucket = buckets.get(key);

    if (!bucket || now - bucket.windowStartedAt > WINDOW_MS) {
      buckets.set(key, { failures: 1, windowStartedAt: now, blockedUntil: 0 });
      continue;
    }

    bucket.failures += 1;
  }
}

/** Percobaan berhasil membersihkan hitungan kartu tersebut. */
export function clearActivationFailures(cardId: string): void {
  buckets.delete("card:" + cardId.toUpperCase());
}

/** Hanya untuk pengujian. */
export function resetRateLimitState(): void {
  buckets.clear();
}

export const RATE_LIMIT_MESSAGE =
  "Terlalu banyak percobaan kode untuk kartu ini. Coba lagi dalam 15 menit.";

export { MAX_FAILURES_PER_CARD, MAX_FAILURES_PER_IP };
