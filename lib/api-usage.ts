import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { apiUsageCounters } from "@/db/schema";

/**
 * Penjaga kuota bulanan untuk API pihak ketiga berbayar.
 *
 * Ini jaminan dari kode sendiri — bukan cuma mengandalkan "budget alert"
 * Google Cloud, yang sifatnya notifikasi doang dan tidak menghentikan
 * pemakaian secara otomatis. Begitu hitungan bulan berjalan mencapai batas
 * aman, pemanggil WAJIB berhenti memanggil API asli dan jatuh ke fallback.
 *
 * Catatan: increment ini baca-lalu-tulis, bukan atomik. Untuk trafik app ini
 * (pencarian bisnis manual oleh admin/pemilik, bukan trafik publik
 * bervolume tinggi) risiko race condition-nya sangat kecil, dan batas aman
 * di bawah sengaja diberi jarak besar dari kuota gratis asli supaya toleran
 * terhadap itu.
 */

function currentMonthKey(prefix: string, now: Date): string {
  return prefix + ":" + now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
}

export type UsageCheckResult = {
  /** True kalau masih di bawah batas aman — boleh lanjut memanggil API asli. */
  allowed: boolean;
  /** Jumlah pemakaian bulan ini SETELAH panggilan ini (kalau allowed). */
  count: number;
};

/**
 * Cek apakah masih di bawah batas aman, lalu tambah hitungan kalau iya.
 * Kalau sudah di batas, hitungan TIDAK ditambah (supaya angkanya berhenti
 * persis di batas, bukan terus naik tanpa arti).
 */
export async function checkAndIncrementMonthlyUsage(
  counterPrefix: string,
  safetyCap: number,
  now = new Date(),
): Promise<UsageCheckResult> {
  const key = currentMonthKey(counterPrefix, now);

  const [existing] = await db
    .select()
    .from(apiUsageCounters)
    .where(eq(apiUsageCounters.key, key))
    .limit(1);

  if (!existing) {
    await db.insert(apiUsageCounters).values({ key, count: 1, updatedAt: now });
    return { allowed: true, count: 1 };
  }

  if (existing.count >= safetyCap) {
    return { allowed: false, count: existing.count };
  }

  const nextCount = existing.count + 1;

  await db
    .update(apiUsageCounters)
    .set({ count: nextCount, updatedAt: now })
    .where(eq(apiUsageCounters.key, key));

  return { allowed: true, count: nextCount };
}

/** Untuk ditampilkan di panel admin nanti — baca tanpa menambah hitungan. */
export async function getMonthlyUsage(counterPrefix: string, now = new Date()): Promise<number> {
  const key = currentMonthKey(counterPrefix, now);

  const [existing] = await db
    .select({ count: apiUsageCounters.count })
    .from(apiUsageCounters)
    .where(eq(apiUsageCounters.key, key))
    .limit(1);

  return existing?.count ?? 0;
}
