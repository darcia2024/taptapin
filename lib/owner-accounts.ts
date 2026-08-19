import { randomInt } from "node:crypto";
import { asc, count, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { adminUsers, cards, user } from "@/db/schema";
import { auth } from "@/lib/auth";

export type OwnerAccount = {
  userId: string;
  name: string;
  email: string;
  cardCount: number;
  activeCardCount: number;
  createdAt: string;
};

export type CreateOwnerResult =
  | { ok: true; owner: OwnerAccount; temporaryPassword: string }
  | { ok: false; message: string };

const PASSWORD_ALPHABET = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const PASSWORD_LENGTH = 12;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Kata sandi awal acak; pemilik menggantinya sendiri nanti. */
function randomPassword(): string {
  let password = "";

  for (let index = 0; index < PASSWORD_LENGTH; index += 1) {
    password += PASSWORD_ALPHABET[randomInt(0, PASSWORD_ALPHABET.length)];
  }

  return password;
}

/**
 * Daftar akun pemilik usaha beserta jumlah kartu yang dipegang.
 * Akun yang terdaftar sebagai admin tidak ikut ditampilkan.
 */
export async function listOwnerAccounts(): Promise<OwnerAccount[]> {
  const adminEmails = await db.select({ email: adminUsers.email }).from(adminUsers);
  const adminEmailSet = new Set(adminEmails.map((row) => row.email));

  const rows = await db
    .select({
      userId: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
      cardCount: count(cards.id),
      activeCardCount: sql<number>`coalesce(sum(case when ${cards.status} = 'aktif' then 1 else 0 end), 0)`,
    })
    .from(user)
    .leftJoin(cards, eq(cards.ownerUserId, user.id))
    .groupBy(user.id)
    .orderBy(asc(user.name));

  return rows
    .filter((row) => !adminEmailSet.has(row.email))
    .map((row) => ({
      userId: row.userId,
      name: row.name,
      email: row.email,
      cardCount: Number(row.cardCount),
      activeCardCount: Number(row.activeCardCount),
      createdAt: row.createdAt.toISOString(),
    }));
}

/**
 * Buat akun pemilik usaha baru.
 *
 * Kata sandi awal dikembalikan sekali di sini untuk diserahkan ke pemilik —
 * setelah itu hanya tersimpan sebagai hash oleh Better Auth.
 */
export async function createOwnerAccount(
  name: string,
  email: string,
): Promise<CreateOwnerResult> {
  const trimmedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();

  if (trimmedName.length < 2) {
    return { ok: false, message: "Nama pemilik minimal 2 huruf." };
  }

  if (!EMAIL_PATTERN.test(normalizedEmail)) {
    return { ok: false, message: "Format email belum benar." };
  }

  const [existing] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, normalizedEmail))
    .limit(1);

  if (existing) {
    return { ok: false, message: "Email ini sudah terdaftar." };
  }

  const temporaryPassword = randomPassword();

  await auth.api.signUpEmail({
    body: { name: trimmedName, email: normalizedEmail, password: temporaryPassword },
  });

  const [created] = await db
    .select({ id: user.id, name: user.name, email: user.email, createdAt: user.createdAt })
    .from(user)
    .where(eq(user.email, normalizedEmail))
    .limit(1);

  if (!created) {
    return { ok: false, message: "Akun gagal dibuat. Coba lagi." };
  }

  return {
    ok: true,
    temporaryPassword,
    owner: {
      userId: created.id,
      name: created.name,
      email: created.email,
      cardCount: 0,
      activeCardCount: 0,
      createdAt: created.createdAt.toISOString(),
    },
  };
}

export type ResetPasswordResult =
  | { ok: true; email: string; name: string; temporaryPassword: string }
  | { ok: false; message: string };

/**
 * Reset kata sandi pemilik oleh admin.
 *
 * Dipakai saat pemilik lupa sandinya — belum ada layanan email, jadi jalur
 * pemulihannya lewat admin. Semua sesi pemilik ikut diputus supaya sandi lama
 * benar-benar tidak berlaku lagi di perangkat mana pun.
 */
export async function resetOwnerPassword(userId: string): Promise<ResetPasswordResult> {
  const [target] = await db
    .select({ id: user.id, name: user.name, email: user.email })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);

  if (!target) {
    return { ok: false, message: "Akun tidak ditemukan." };
  }

  // Akun admin tidak boleh direset lewat jalur ini, supaya staff tidak bisa
  // mengambil alih akun admin lain.
  const [isAdmin] = await db
    .select({ id: adminUsers.id })
    .from(adminUsers)
    .where(eq(adminUsers.email, target.email))
    .limit(1);

  if (isAdmin) {
    return {
      ok: false,
      message: "Akun admin tidak bisa direset dari sini. Ganti lewat halaman Akun saya.",
    };
  }

  const temporaryPassword = randomPassword();
  const ctx = await auth.$context;

  await ctx.internalAdapter.updatePassword(
    target.id,
    await ctx.password.hash(temporaryPassword),
  );
  await ctx.internalAdapter.deleteUserSessions(target.id);

  return {
    ok: true,
    email: target.email,
    name: target.name,
    temporaryPassword,
  };
}
