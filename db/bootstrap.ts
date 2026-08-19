/**
 * Siapkan database produksi seperlunya: satu akun superadmin, tidak lebih.
 *
 * Berbeda dengan `db/seed.ts` yang mengosongkan tabel lebih dulu (khusus
 * pengembangan), skrip ini aman dijalankan berulang kali pada database berisi —
 * kalau akunnya sudah ada, skrip berhenti tanpa mengubah apa pun. Dipanggil
 * otomatis pada setiap build lewat `npm run build`.
 */

import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { adminUsers, user } from "@/db/schema";
import { auth } from "@/lib/auth";

const SUPERADMIN_EMAIL = process.env.SUPERADMIN_EMAIL ?? "daru.fahma@gmail.com";
const SUPERADMIN_NAME = process.env.SUPERADMIN_NAME ?? "Daru Fahma";
const SUPERADMIN_PASSWORD = process.env.SUPERADMIN_PASSWORD;

async function bootstrap() {
  // Build lokal memakai berkas SQLite sekali pakai; tidak ada gunanya menaruh
  // akun superadmin di sana, jadi lewati saja supaya `npm run build` di laptop
  // tidak menuntut kata sandi produksi.
  const isLocalFileDatabase = (process.env.DATABASE_URL ?? "file:").startsWith("file:");

  if (isLocalFileDatabase) {
    console.log("Database lokal terdeteksi, bootstrap superadmin dilewati.");
    return;
  }

  const [existing] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, SUPERADMIN_EMAIL))
    .limit(1);

  if (existing) {
    console.log("Superadmin sudah ada, tidak ada yang diubah:", SUPERADMIN_EMAIL);
    return;
  }

  if (!SUPERADMIN_PASSWORD) {
    // Sengaja tidak memakai kata sandi bawaan: akun superadmin kosong tanpa
    // kata sandi yang dipilih sadar lebih berbahaya daripada build yang gagal.
    throw new Error(
      "SUPERADMIN_PASSWORD belum diisi, sehingga akun superadmin tidak dibuat.",
    );
  }

  await auth.api.signUpEmail({
    body: {
      name: SUPERADMIN_NAME,
      email: SUPERADMIN_EMAIL,
      password: SUPERADMIN_PASSWORD,
    },
  });

  // Kata sandi tetap dipegang Better Auth; baris ini hanya menandai perannya.
  await db.insert(adminUsers).values({
    email: SUPERADMIN_EMAIL,
    passwordHash: "dikelola-better-auth",
    role: "superadmin",
  });

  console.log("Superadmin dibuat:", SUPERADMIN_EMAIL);
}

bootstrap()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
