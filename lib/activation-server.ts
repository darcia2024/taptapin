import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { cards, customers, user } from "@/db/schema";
import {
  buildRedirectUrl,
  buildReviewUrl,
  formatActivationTimestamp,
  isValidActivationCode,
  isValidCardId,
  type ActivateCardResult,
  type ActivationCard,
  type BusinessPlace,
  type VerifyActivationResult,
} from "@/lib/activation";

const SCRYPT_KEY_LENGTH = 64;
const HASH_PREFIX = "scrypt";

/**
 * Simpan Kode Aktivasi Unik sebagai hash, bukan teks polos.
 * Format: `scrypt$<salt hex>$<turunan hex>`.
 */
export function hashActivationCode(activationCode: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(activationCode, salt, SCRYPT_KEY_LENGTH).toString("hex");

  return [HASH_PREFIX, salt, derived].join("$");
}

export function matchesActivationCode(activationCode: string, storedHash: string): boolean {
  const [prefix, salt, derived] = storedHash.split("$");

  if (prefix !== HASH_PREFIX || !salt || !derived) {
    return false;
  }

  const expected = Buffer.from(derived, "hex");
  const actual = scryptSync(activationCode, salt, expected.length);

  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

type CardRow = typeof cards.$inferSelect;

function formatPurchaseDate(date: Date | null): string | null {
  if (!date) {
    return null;
  }

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

async function findOwnerName(card: CardRow): Promise<string | null> {
  const [buyer] = await db
    .select({ name: customers.name })
    .from(customers)
    .where(eq(customers.cardId, card.id))
    .limit(1);

  if (buyer?.name) {
    return buyer.name;
  }

  if (!card.ownerUserId) {
    return null;
  }

  const [owner] = await db
    .select({ name: user.name })
    .from(user)
    .where(eq(user.id, card.ownerUserId))
    .limit(1);

  return owner?.name ?? null;
}

async function findPurchaseDate(card: CardRow): Promise<Date | null> {
  const [buyer] = await db
    .select({ purchasedAt: customers.purchasedAt })
    .from(customers)
    .where(eq(customers.cardId, card.id))
    .limit(1);

  return buyer?.purchasedAt ?? null;
}

async function toActivationCard(card: CardRow): Promise<ActivationCard> {
  return {
    cardId: card.cardId,
    status: card.status,
    ownerName: await findOwnerName(card),
    businessName: card.businessName,
    purchasedAt: formatPurchaseDate(await findPurchaseDate(card)),
  };
}

async function findCardByCardId(cardId: string): Promise<CardRow | null> {
  const [card] = await db.select().from(cards).where(eq(cards.cardId, cardId)).limit(1);

  return card ?? null;
}

const MISMATCH_MESSAGE =
  "Card ID dan Kode Aktivasi tidak cocok. Periksa kembali kode yang tertera pada kartu.";

/**
 * Validasi Card ID + Kode Aktivasi Unik terhadap database.
 *
 * Kartu yang tidak ditemukan dan kode yang salah sengaja menghasilkan pesan yang
 * sama, supaya Card ID yang valid tidak bisa ditebak dari respons.
 */
export async function verifyActivationCredentials(
  cardId: string,
  activationCode: string,
): Promise<VerifyActivationResult> {
  if (!isValidCardId(cardId) || !isValidActivationCode(activationCode)) {
    return { ok: false, reason: "not-found", message: MISMATCH_MESSAGE };
  }

  const card = await findCardByCardId(cardId);

  if (!card || !matchesActivationCode(activationCode, card.activationCodeHash)) {
    return { ok: false, reason: "not-found", message: MISMATCH_MESSAGE };
  }

  if (card.status === "aktif") {
    return {
      ok: false,
      reason: "already-active",
      message:
        "Kartu ini sudah aktif dan terhubung ke " +
        (card.businessName ?? "sebuah bisnis") +
        ". Ubah tujuan kartu lewat menu pengaturan kartu.",
    };
  }

  if (card.status === "nonaktif") {
    return {
      ok: false,
      reason: "card-disabled",
      message: "Kartu ini dinonaktifkan. Hubungi tim Go Review untuk bantuan.",
    };
  }

  return { ok: true, card: await toActivationCard(card) };
}

/**
 * Hubungkan kartu ke bisnis tujuan.
 *
 * Kode aktivasi divalidasi ulang di sini supaya langkah konfirmasi tidak bisa
 * dilewati dengan memanggil endpoint aktivasi secara langsung.
 */
export async function activateCardForBusiness(
  cardId: string,
  activationCode: string,
  business: BusinessPlace,
  /** Akun pemilik yang sedang masuk, kalau aktivasi dilakukan secara mandiri. */
  ownerUserId?: string | null,
): Promise<ActivateCardResult> {
  const verification = await verifyActivationCredentials(cardId, activationCode);

  if (!verification.ok) {
    return { ok: false, message: verification.message };
  }

  const card = await findCardByCardId(cardId);

  if (!card) {
    return { ok: false, message: MISMATCH_MESSAGE };
  }

  // Kartu yang sudah terdaftar atas akun lain tidak boleh berpindah tangan diam-diam,
  // sekalipun pemegangnya tahu kode aktivasi.
  if (ownerUserId && card.ownerUserId && card.ownerUserId !== ownerUserId) {
    return {
      ok: false,
      message:
        "Kartu ini sudah terdaftar atas akun lain. Hubungi tim Go Review untuk memindahkannya.",
    };
  }

  const activatedAt = new Date();
  const reviewUrl = business.reviewUrl || buildReviewUrl(business.placeId);
  const linkedOwnerId = ownerUserId ?? card.ownerUserId ?? null;

  await db
    .update(cards)
    .set({
      status: "aktif",
      businessName: business.name,
      googlePlaceId: business.placeId,
      reviewUrl,
      ownerUserId: linkedOwnerId,
      activatedAt,
      updatedAt: activatedAt,
    })
    .where(eq(cards.cardId, cardId));

  return {
    ok: true,
    activation: {
      cardId,
      businessName: business.name,
      address: business.address,
      placeId: business.placeId,
      reviewUrl,
      redirectUrl: buildRedirectUrl(cardId),
      activatedAt: formatActivationTimestamp(activatedAt),
      linkedToAccount: Boolean(linkedOwnerId),
    },
  };
}
